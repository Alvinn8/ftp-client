import React, { useEffect, useRef, useState } from "react";
import EditorControls from "@common/ui/editor/EditorControls";
import Dialog from "@common/Dialog";
import "./TextEditor.css";
import {
    getSyntaxValidationForSave,
    SyntaxValidation,
} from "./syntaxValidation";

interface TextEditorProps {
    EditorComponent: React.FC<TextEditorData>;
}

export interface TextEditorData {
    text: string;
    absolutePath: string;
    readOnly: boolean;
    valueProvider: {
        getValue(): string;
    };
}

const TextEditor: React.FC<TextEditorProps> = ({ EditorComponent }) => {
    const [data, setData] = useState<TextEditorData>(null);
    const [allowSaving, setAllowSaving] = useState(false);
    const syntaxValidation = useRef<Promise<SyntaxValidation | null>>(null);

    useEffect(() => {
        const data = window["textEditorData"];
        if (!data) {
            window.close();
        }
        setData({
            text: data.text,
            absolutePath: data.absolutePath,
            readOnly: data.readOnly,
            valueProvider: {
                getValue() {
                    throw new Error("No valueProvider registered");
                },
            },
        });
        setAllowSaving(data.allowSaving);
        if (data.allowSaving) {
            syntaxValidation.current = getSyntaxValidationForSave(
                data.absolutePath,
                data.text,
            ).catch((e) => {
                console.error("Failed to set up syntax validation", e);
                return null;
            });
        }
        document.title = data.title;
    }, []);

    const handleSave = async (): Promise<boolean> => {
        const text = data.valueProvider.getValue();
        const validation = await syntaxValidation.current;
        if (validation) {
            const error = await validation.validate(text);
            if (error !== null) {
                const shouldSave = await Dialog.confirm(
                    `Invalid ${validation.languageName} syntax`,
                    `The file contains invalid ${validation.languageName} syntax: ${error}. Saving it may cause the program that reads this file to fail. Do you want to save anyway?`,
                    "Cancel",
                    "Save anyway",
                );
                if (!shouldSave) return false;
            }
        }
        window["save"](text);
        return true;
    };

    if (!data) return <p>Loading...</p>;

    return (
        <div className="text-editor-container">
            <>
                <EditorControls allowSaving={allowSaving} onSave={handleSave} />
                <EditorComponent {...data} />
                <EditorControls allowSaving={allowSaving} onSave={handleSave} />
            </>
        </div>
    );
};

export default TextEditor;
