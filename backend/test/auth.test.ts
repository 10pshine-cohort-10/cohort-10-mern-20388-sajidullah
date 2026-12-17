process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret-key-with-at-least-thirty-two-characters";
process.env.JWT_EXPIRES_IN = "1h";

import { expect } from "chai";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import sinon from "sinon";
import request from "supertest";
import app from "../src/app";
import { TokenRevocation } from "../src/models/token-revocation.model";
import { User } from "../src/models/user.model";

describe("Auth API", () => {
  afterEach(() => {
    sinon.restore();
  });

  it("GET /api/health returns 200 success", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).to.equal(200);
    expect(res.body.status).to.equal("success");
  });

  describe("POST /api/auth/signup", () => {
    it("rejects non-string or missing credentials with 400", async () => {
      const res = await request(app).post("/api/auth/signup").send({
        name: "Sajid",
        email: 12345,
        password: "password123",
      });

      expect(res.status).to.equal(400);
      expect(res.body.status).to.equal("fail");
    });

    it("rejects duplicate email with 409", async () => {
      sinon.stub(User, "findOne").resolves({ _id: "existing-id" } as never);

      const res = await request(app).post("/api/auth/signup").send({
        name: "Sajid",
        email: "sajid@example.com",
        password: "password123",
      });

      expect(res.status).to.equal(409);
      expect(res.body.message).to.include("already exists");
    });

    it("creates a new user and returns a JWT token", async () => {
      sinon.stub(User, "findOne").resolves(null);
      sinon.stub(User.prototype, "save").resolves(undefined as never);

      const res = await request(app).post("/api/auth/signup").send({
        name: "Sajid",
        email: "sajid@example.com",
        password: "password123",
      });

      expect(res.status).to.equal(201);
      expect(res.body.status).to.equal("success");
      expect(res.body.data.token).to.be.a("string");
      expect(res.body.data.user.email).to.equal("sajid@example.com");
      expect(res.body.data.user).to.not.have.property("password");
    });
  });

  describe("POST /api/auth/login", () => {
    it("rejects invalid credentials with 401", async () => {
      const selectStub = sinon.stub().resolves(null);
      sinon.stub(User, "findOne").returns({ select: selectStub } as never);

      const res = await request(app).post("/api/auth/login").send({
        email: "missing@example.com",
        password: "password123",
      });

      expect(res.status).to.equal(401);
      expect(res.body.message).to.equal("Invalid email or password");
    });

    it("authenticates a valid user and returns a token", async () => {
      const userId = new mongoose.Types.ObjectId();
      const mockUser = {
        _id: userId,
        name: "Sajid",
        email: "sajid@example.com",
        password: "hashed-password",
        comparePassword: sinon.stub().resolves(true),
      };
      const selectStub = sinon.stub().resolves(mockUser);
      sinon.stub(User, "findOne").returns({ select: selectStub } as never);

      const res = await request(app).post("/api/auth/login").send({
        email: "sajid@example.com",
        password: "password123",
      });

      expect(res.status).to.equal(200);
      expect(res.body.data.token).to.be.a("string");
      expect(res.body.data.user.id).to.equal(userId.toString());
    });
  });

  describe("Protected Auth Routes", () => {
    it("GET /api/auth/me rejects missing Bearer token with 401", async () => {
      const res = await request(app).get("/api/auth/me");
      expect(res.status).to.equal(401);
    });

    it("GET /api/auth/me rejects a revoked token with 401", async () => {
      const token = jwt.sign(
        { id: "user-1", email: "sajid@example.com" },
        process.env.JWT_SECRET!,
        { expiresIn: "1h" }
      );
      sinon
        .stub(TokenRevocation, "exists")
        .resolves({ _id: "revoked" } as never);

      const res = await request(app)
        .get("/api/auth/me")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).to.equal(401);
      expect(res.body.message).to.equal("Authentication token has been revoked");
    });

    it("POST /api/auth/logout revokes the token and returns 200", async () => {
      const token = jwt.sign(
        { id: "user-1", email: "sajid@example.com" },
        process.env.JWT_SECRET!,
        { expiresIn: "1h" }
      );
      sinon.stub(TokenRevocation, "exists").resolves(null);
      const createStub = sinon
        .stub(TokenRevocation, "create")
        .resolves({} as never);

      const res = await request(app)
        .post("/api/auth/logout")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).to.equal(200);
      expect(createStub.calledOnce).to.equal(true);
    });

    it("PUT /api/auth/password rejects incorrect current password with 401", async () => {
      const userId = new mongoose.Types.ObjectId().toString();
      const token = jwt.sign(
        { id: userId, email: "sajid@example.com" },
        process.env.JWT_SECRET!,
        { expiresIn: "1h" }
      );
      sinon.stub(TokenRevocation, "exists").resolves(null);

      const mockUser = {
        _id: userId,
        password: "hashed-password",
        comparePassword: sinon.stub().resolves(false),
      };
      const selectStub = sinon.stub().resolves(mockUser);
      sinon.stub(User, "findById").returns({ select: selectStub } as never);

      const res = await request(app)
        .put("/api/auth/password")
        .set("Authorization", `Bearer ${token}`)
        .send({
          currentPassword: "wrong-password",
          newPassword: "new-password123",
        });

      expect(res.status).to.equal(401);
      expect(res.body.message).to.equal("Current password is incorrect");
    });

    it("PUT /api/auth/password updates password when current password matches", async () => {
      const userId = new mongoose.Types.ObjectId().toString();
      const token = jwt.sign(
        { id: userId, email: "sajid@example.com" },
        process.env.JWT_SECRET!,
        { expiresIn: "1h" }
      );
      sinon.stub(TokenRevocation, "exists").resolves(null);

      const saveStub = sinon.stub().resolves(undefined);
      const mockUser = {
        _id: userId,
        password: "hashed-password",
        comparePassword: sinon.stub().resolves(true),
        save: saveStub,
      };
      const selectStub = sinon.stub().resolves(mockUser);
      sinon.stub(User, "findById").returns({ select: selectStub } as never);

      const res = await request(app)
        .put("/api/auth/password")
        .set("Authorization", `Bearer ${token}`)
        .send({
          currentPassword: "old-password123",
          newPassword: "new-password123",
        });

      expect(res.status).to.equal(200);
      expect(res.body.status).to.equal("success");
      expect(mockUser.password).to.equal("new-password123");
      expect(saveStub.calledOnce).to.equal(true);
    });
  });
});
