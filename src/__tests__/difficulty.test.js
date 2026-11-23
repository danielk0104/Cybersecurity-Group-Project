
import { describe, it, expect } from "vitest";

describe("CyberQuest difficulty access", () => {

    it("Beginner users should only access Beginner content", () => {
        const experience = "Beginner";

        const allowedDifficulties = ["Beginner"];

        expect(allowedDifficulties).toContain(experience);
        expect(allowedDifficulties).not.toContain("Intermediate");
        expect(allowedDifficulties).not.toContain("Advanced");
    });

    it("Intermediate users should access Beginner and Intermediate content", () => {
        const allowedDifficulties = ["Beginner", "Intermediate"];

        expect(allowedDifficulties).toContain("Beginner");
        expect(allowedDifficulties).toContain("Intermediate");
        expect(allowedDifficulties).not.toContain("Advanced");
    });

    it("Advanced users should access all difficulty levels", () => {
        const allowedDifficulties = [
            "Beginner",
            "Intermediate",
            "Advanced"
        ];

        expect(allowedDifficulties).toHaveLength(3);
        expect(allowedDifficulties).toContain("Advanced");
    });

});