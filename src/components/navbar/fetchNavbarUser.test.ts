import { beforeEach, describe, expect, it, vi } from "vitest";
import { fetchNavbarUser } from "./fetchNavbarUser";

const {
	mockLogStructured,
	mockCaptureUnexpectedError,
} = vi.hoisted(() => ({
	mockLogStructured: vi.fn(),
	mockCaptureUnexpectedError: vi.fn(),
}));

vi.mock("../../logging", () => ({
	logStructured: mockLogStructured,
	captureUnexpectedError: mockCaptureUnexpectedError,
}));

describe("fetchNavbarUser", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it("returns session data on a successful JSON response", async () => {
		const fetchFn = vi.fn().mockResolvedValue({
			ok: true,
			status: 200,
			json: async () => ({
				profileThumbnail: "https://cdn.example/avatar.png",
				messages: 4,
			}),
		});

		const result = await fetchNavbarUser({ fetchFn, userUrl: "/user" });

		expect(result).toEqual({
			kind: "success",
			data: {
				profileThumbnail: "https://cdn.example/avatar.png",
				messages: 4,
			},
		});
		expect(mockLogStructured).not.toHaveBeenCalled();
		expect(mockCaptureUnexpectedError).not.toHaveBeenCalled();
	});

	it("treats 401 as signed out with info logging only", async () => {
		const fetchFn = vi.fn().mockResolvedValue({
			ok: false,
			status: 401,
			json: async () => ({}),
		});

		const result = await fetchNavbarUser({ fetchFn });

		expect(result).toEqual({ kind: "signed_out" });
		expect(mockLogStructured).toHaveBeenCalledWith(
			"info",
			"navbar_user_signed_out",
			expect.objectContaining({ httpStatus: 401 }),
		);
		expect(mockCaptureUnexpectedError).not.toHaveBeenCalled();
	});

	it("treats unexpected HTTP status as signed out and reports to Sentry", async () => {
		const fetchFn = vi.fn().mockResolvedValue({
			ok: false,
			status: 503,
			json: async () => ({}),
		});

		const result = await fetchNavbarUser({ fetchFn });

		expect(result).toEqual({ kind: "signed_out" });
		expect(mockLogStructured).toHaveBeenCalledWith(
			"warn",
			"navbar_user_fetch_failed",
			expect.objectContaining({ httpStatus: 503, reason: "http" }),
		);
		expect(mockCaptureUnexpectedError).toHaveBeenCalled();
	});

	it("treats non-JSON success bodies as signed out with info logging only", async () => {
		const fetchFn = vi.fn().mockResolvedValue({
			ok: true,
			status: 200,
			json: async () => {
				throw new SyntaxError("Unexpected token");
			},
		});

		const result = await fetchNavbarUser({ fetchFn });

		expect(result).toEqual({ kind: "signed_out" });
		expect(mockLogStructured).toHaveBeenCalledWith(
			"info",
			"navbar_user_signed_out",
			expect.objectContaining({ httpStatus: 200 }),
		);
		expect(mockCaptureUnexpectedError).not.toHaveBeenCalled();
	});

	it("treats network failures as signed out and reports to Sentry", async () => {
		const fetchFn = vi
			.fn()
			.mockRejectedValue(new TypeError("Failed to fetch"));

		const result = await fetchNavbarUser({ fetchFn });

		expect(result).toEqual({ kind: "signed_out" });
		expect(mockLogStructured).toHaveBeenCalledWith(
			"error",
			"navbar_user_fetch_failed",
			expect.objectContaining({ reason: "network" }),
		);
		expect(mockCaptureUnexpectedError).toHaveBeenCalled();
	});
});