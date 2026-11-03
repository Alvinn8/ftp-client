import { describe, expect, it } from "vitest";
import {
    getSyntaxValidation,
    getSyntaxValidationForSave,
} from "./syntaxValidation";

describe("getSyntaxValidation", () => {
    it("returns null for unsupported files", () => {
        expect(getSyntaxValidation("/a/b.txt")).toBeNull();
        expect(getSyntaxValidation("/a/b.json5")).toBeNull();
        expect(getSyntaxValidation("/a.json/b")).toBeNull();
    });

    it("validates JSON", async () => {
        const validation = getSyntaxValidation("/config/settings.json");
        expect(validation?.languageName).toBe("JSON");
        expect(await validation!.validate('{"a": 1}')).toBeNull();
        expect(await validation!.validate('{"a": 1,}')).toEqual(
            expect.any(String),
        );
    });

    it("validates TOML", async () => {
        const validation = getSyntaxValidation("/config/settings.TOML");
        expect(validation?.languageName).toBe("TOML");
        expect(await validation!.validate('a = 1\n[b]\nc = "d"')).toBeNull();
        expect(await validation!.validate("a = \n")).toEqual(
            expect.any(String),
        );
    });

    it("validates YAML", async () => {
        expect(getSyntaxValidation("config.yml")?.languageName).toBe("YAML");
        const validation = getSyntaxValidation("/config/settings.yaml");
        expect(validation?.languageName).toBe("YAML");
        expect(await validation!.validate("a: 1\nb:\n  - c\n")).toBeNull();
        expect(await validation!.validate("a: 1\n---\nb: 2\n")).toBeNull();
        expect(await validation!.validate("")).toBeNull();
        expect(await validation!.validate("a: 1\n  b: 2\n")).toMatch(
            /line 1, column 4$/,
        );
        expect(await validation!.validate("a: 1\na: 2\n")).toEqual(
            expect.any(String),
        );
    });
});

describe("getSyntaxValidationForSave", () => {
    it("validates when the original file is valid", async () => {
        expect(
            await getSyntaxValidationForSave("a.json", '{"a": 1}'),
        ).not.toBeNull();
    });

    it("validates when the original file is empty", async () => {
        expect(
            await getSyntaxValidationForSave("a.json", "  \n"),
        ).not.toBeNull();
    });

    it("skips validation when the original file is invalid", async () => {
        expect(
            await getSyntaxValidationForSave("a.json", '// comment\n{"a": 1}'),
        ).toBeNull();
        expect(await getSyntaxValidationForSave("a.toml", "a = ")).toBeNull();
    });
});
