process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret-key-with-at-least-thirty-two-characters";
process.env.JWT_EXPIRES_IN = "1h";

import { expect } from "chai";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import sinon from "sinon";
import request from "supertest";
import app from "../src/app";
import { Note } from "../src/models/note.model";
import { TokenRevocation } from "../src/models/token-revocation.model";

const signTestToken = (userId: string, email: string): string =>
  jwt.sign({ id: userId, email }, process.env.JWT_SECRET!, {
    expiresIn: "1h",
  });

describe("Notes API & User Isolation", () => {
  const userAId = new mongoose.Types.ObjectId().toString();
  const userBId = new mongoose.Types.ObjectId().toString();
  const userAToken = signTestToken(userAId, "usera@example.com");
  const userBToken = signTestToken(userBId, "userb@example.com");

  beforeEach(() => {
    sinon.stub(TokenRevocation, "exists").resolves(null);
  });

  afterEach(() => {
    sinon.restore();
  });

  it("rejects unauthenticated access to /api/notes with 401", async () => {
    const res = await request(app).get("/api/notes");
    expect(res.status).to.equal(401);
  });

  describe("POST /api/notes", () => {
    it("rejects non-string or empty title with 400", async () => {
      const res = await request(app)
        .post("/api/notes")
        .set("Authorization", `Bearer ${userAToken}`)
        .send({ title: 42, content: "<p>Hello</p>" });

      expect(res.status).to.equal(400);
      expect(res.body.status).to.equal("fail");
    });

    it("sanitizes dangerous HTML before persisting a note", async () => {
      const leanStub = sinon.stub().resolves([]);
      const readSlotsStub = sinon.stub().returns({ lean: leanStub });
      const selectStub = sinon.stub().returns({ read: readSlotsStub });
      sinon.stub(Note, "find").returns({ select: selectStub } as never);

      const countReadStub = sinon.stub().resolves(0);
      sinon
        .stub(Note, "countDocuments")
        .returns({ read: countReadStub } as never);

      const createStub = sinon.stub(Note, "create").callsFake((doc: unknown) => {
        const record = doc as { title: string; content: string; user: unknown };
        return Promise.resolve({
          _id: new mongoose.Types.ObjectId(),
          title: record.title,
          content: record.content,
          user: record.user,
        }) as never;
      });

      const res = await request(app)
        .post("/api/notes")
        .set("Authorization", `Bearer ${userAToken}`)
        .send({
          title: "Security Note",
          content: '<p>Safe text</p><script>alert("xss")</script>',
        });

      expect(res.status).to.equal(201);
      expect(createStub.calledOnce).to.equal(true);
      expect(res.body.data.note.content).to.equal("<p>Safe text</p>");
      expect(res.body.data.note.content).to.not.include("<script>");
    });

    it("returns 409 when the 100-note per-user quota is reached", async () => {
      const leanStub = sinon.stub().resolves([]);
      const readSlotsStub = sinon.stub().returns({ lean: leanStub });
      const selectStub = sinon.stub().returns({ read: readSlotsStub });
      sinon.stub(Note, "find").returns({ select: selectStub } as never);

      const countReadStub = sinon.stub().resolves(100);
      sinon
        .stub(Note, "countDocuments")
        .returns({ read: countReadStub } as never);

      const res = await request(app)
        .post("/api/notes")
        .set("Authorization", `Bearer ${userAToken}`)
        .send({ title: "Over Quota Note", content: "<p>Test</p>" });

      expect(res.status).to.equal(409);
      expect(res.body.message).to.include("Note limit reached");
    });
  });

  describe("GET /api/notes", () => {
    it("returns paginated notes scoped to the authenticated user", async () => {
      const notesList = [
        {
          _id: new mongoose.Types.ObjectId(),
          title: "User A Note",
          content: "<p>Private</p>",
          user: userAId,
        },
      ];
      const limitStub = sinon.stub().resolves(notesList);
      const skipStub = sinon.stub().returns({ limit: limitStub });
      const sortStub = sinon.stub().returns({ skip: skipStub });
      const findStub = sinon.stub(Note, "find").returns({ sort: sortStub } as never);
      sinon.stub(Note, "countDocuments").resolves(1);

      const res = await request(app)
        .get("/api/notes?page=1&limit=10")
        .set("Authorization", `Bearer ${userAToken}`);

      expect(res.status).to.equal(200);
      expect(findStub.calledWith({ user: userAId })).to.equal(true);
      expect(res.body.data.notes).to.have.lengthOf(1);
      expect(res.body.data.pagination).to.deep.equal({
        page: 1,
        limit: 10,
        totalResults: 1,
        totalPages: 1,
      });
    });

    it("rejects invalid pagination query parameters with 400", async () => {
      const res = await request(app)
        .get("/api/notes?page=0&limit=10")
        .set("Authorization", `Bearer ${userAToken}`);

      expect(res.status).to.equal(400);
    });

    it("filters notes by title when search query parameter is provided", async () => {
      const limitStub = sinon.stub().resolves([]);
      const skipStub = sinon.stub().returns({ limit: limitStub });
      const sortStub = sinon.stub().returns({ skip: skipStub });
      const findStub = sinon.stub(Note, "find").returns({ sort: sortStub } as never);
      sinon.stub(Note, "countDocuments").resolves(0);

      const res = await request(app)
        .get("/api/notes?search=meeting")
        .set("Authorization", `Bearer ${userAToken}`);

      expect(res.status).to.equal(200);
      expect(
        findStub.calledWith({
          user: userAId,
          title: { $regex: "meeting", $options: "i" },
        })
      ).to.equal(true);
    });
  });

  describe("User Isolation on Single-Note Routes", () => {
    const noteId = new mongoose.Types.ObjectId().toString();

    it("blocks User B from reading User A's note (returns 404)", async () => {
      const findOneStub = sinon.stub(Note, "findOne").resolves(null);

      const res = await request(app)
        .get(`/api/notes/${noteId}`)
        .set("Authorization", `Bearer ${userBToken}`);

      expect(res.status).to.equal(404);
      expect(findOneStub.calledWith({ _id: noteId, user: userBId })).to.equal(
        true
      );
    });

    it("allows User A to read their own note", async () => {
      sinon.stub(Note, "findOne").resolves({
        _id: noteId,
        title: "Owned Note",
        content: "<p>Hello</p>",
        user: userAId,
      } as never);

      const res = await request(app)
        .get(`/api/notes/${noteId}`)
        .set("Authorization", `Bearer ${userAToken}`);

      expect(res.status).to.equal(200);
      expect(res.body.data.note.title).to.equal("Owned Note");
    });

    it("blocks User B from updating User A's note (returns 404)", async () => {
      const updateStub = sinon.stub(Note, "findOneAndUpdate").resolves(null);

      const res = await request(app)
        .put(`/api/notes/${noteId}`)
        .set("Authorization", `Bearer ${userBToken}`)
        .send({ title: "Hijacked Title" });

      expect(res.status).to.equal(404);
      expect(
        updateStub.calledWithMatch({ _id: noteId, user: userBId })
      ).to.equal(true);
    });

    it("blocks User B from deleting User A's note (returns 404)", async () => {
      const deleteStub = sinon.stub(Note, "findOneAndDelete").resolves(null);

      const res = await request(app)
        .delete(`/api/notes/${noteId}`)
        .set("Authorization", `Bearer ${userBToken}`);

      expect(res.status).to.equal(404);
      expect(
        deleteStub.calledWith({ _id: noteId, user: userBId })
      ).to.equal(true);
    });
  });
});
