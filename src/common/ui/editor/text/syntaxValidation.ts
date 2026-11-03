/**
 * Validates the syntax of a text. Returns an error message if the syntax is
 * invalid, or null if the syntax is valid.
 */
export type SyntaxValidator = (
    text: string,
) => string | null | Promise<string | null>;

export interface SyntaxValidation {
    /** The display name of the language, e.g. "JSON". */
    languageName: string;
    validate: SyntaxValidator;
}

const validateJson: SyntaxValidator = (text) => {
    try {
        JSON.parse(text);
        return null;
    } catch (e) {
        return e instanceof Error ? e.message : String(e);
    }
};

const validateToml: SyntaxValidator = async (text) => {
    const { parse, TomlError } = await import("smol-toml");
    try {
        parse(text);
        return null;
    } catch (e) {
        if (e instanceof TomlError) {
            // The message contains a multi-line code excerpt, keep only the
            // first line and add the position instead.
            const message = e.message.split("\n")[0];
            return `${message} (line ${e.line}, column ${e.column})`;
        }
        return e instanceof Error ? e.message : String(e);
    }
};

const validateYaml: SyntaxValidator = async (text) => {
    const { parseAllDocuments } = await import("yaml");
    // Use parseAllDocuments since files may contain multiple documents.
    for (const document of parseAllDocuments(text)) {
        if (document.errors.length > 0) {
            // The message contains a multi-line code excerpt after the
            // position, keep only the first line.
            return document.errors[0].message.split("\n")[0].replace(/:$/, "");
        }
    }
    return null;
};

function getExtension(path: string): string {
    const fileName = path.substring(path.lastIndexOf("/") + 1);
    const index = fileName.lastIndexOf(".");
    return index === -1 ? "" : fileName.substring(index).toLowerCase();
}

/**
 * Get the syntax validation to use for a file, or null if the file type does
 * not have syntax validation.
 *
 * @param path The path or name of the file.
 */
export function getSyntaxValidation(path: string): SyntaxValidation | null {
    switch (getExtension(path)) {
        case ".json":
        case ".mcmeta":
            return { languageName: "JSON", validate: validateJson };
        case ".toml":
            return { languageName: "TOML", validate: validateToml };
        case ".yml":
        case ".yaml":
            return { languageName: "YAML", validate: validateYaml };
        default:
            return null;
    }
}

/**
 * Get the syntax validation to use when saving a file that was opened with the
 * specified text. If the file was already invalid when it was opened, no
 * validation is performed, since the file may be using a syntax extension (for
 * example JSON with comments) that the validator does not understand.
 *
 * @param path The path or name of the file.
 * @param originalText The text of the file when it was opened.
 * @returns The validation to perform when saving, or null.
 */
export async function getSyntaxValidationForSave(
    path: string,
    originalText: string,
): Promise<SyntaxValidation | null> {
    const validation = getSyntaxValidation(path);
    if (!validation) return null;
    // Empty files (e.g. newly created) are not valid JSON, but we still want
    // to validate what the user writes in them.
    if (originalText.trim() === "") return validation;
    const error = await validation.validate(originalText);
    return error === null ? validation : null;
}
