import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { LoginPage } from "../pages/LoginPage";
import { SignupPage } from "../pages/SignupPage";
import { login, signup } from "../services/authService";

jest.mock("../services/authService", () => ({
  login: jest.fn(),
  signup: jest.fn(),
  logout: jest.fn(),
  getMe: jest.fn(),
  updatePassword: jest.fn(),
}));

const mockedLogin = login as jest.MockedFunction<typeof login>;
const mockedSignup = signup as jest.MockedFunction<typeof signup>;

describe("LoginPage & SignupPage", () => {
  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
  });

  it("shows validation errors when submitting empty login form", async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={["/login"]}>
        <LoginPage />
      </MemoryRouter>
    );

    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(screen.getByText("Email is required")).toBeInTheDocument();
    expect(screen.getByText("Password is required")).toBeInTheDocument();
    expect(mockedLogin).not.toHaveBeenCalled();
  });

  it("clears server error when user edits credentials and navigates on success", async () => {
    const user = userEvent.setup();
    mockedLogin
      .mockRejectedValueOnce(new Error("Invalid email or password"))
      .mockResolvedValueOnce({
        user: { id: "1", name: "Sajid", email: "sajid@example.com" },
        token: "jwt-token",
      });

    render(
      <MemoryRouter initialEntries={["/login"]}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<div>Dashboard View</div>} />
        </Routes>
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText("Email address"), "sajid@example.com");
    await user.type(screen.getByLabelText("Password"), "wrongpass");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(
      await screen.findByText("Invalid email or password")
    ).toBeInTheDocument();

    await user.clear(screen.getByLabelText("Password"));
    expect(
      screen.queryByText("Invalid email or password")
    ).not.toBeInTheDocument();

    await user.type(screen.getByLabelText("Password"), "correctpass");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() => {
      expect(screen.getByText("Dashboard View")).toBeInTheDocument();
    });
  });

  it("validates signup inputs and calls signup service on valid submission", async () => {
    const user = userEvent.setup();
    mockedSignup.mockResolvedValueOnce({
      user: { id: "1", name: "Sajid Khan", email: "sajid@example.com" },
      token: "jwt-token",
    });

    render(
      <MemoryRouter initialEntries={["/signup"]}>
        <Routes>
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/" element={<div>Dashboard View</div>} />
        </Routes>
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText("Full name"), "Sajid Khan");
    await user.type(screen.getByLabelText("Email address"), "sajid@example.com");
    await user.type(screen.getByLabelText("Password"), "password123");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    await waitFor(() => {
      expect(mockedSignup).toHaveBeenCalledWith({
        name: "Sajid Khan",
        email: "sajid@example.com",
        password: "password123",
      });
      expect(screen.getByText("Dashboard View")).toBeInTheDocument();
    });
  });
});
