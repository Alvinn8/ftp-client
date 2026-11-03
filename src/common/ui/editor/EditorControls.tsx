import React, { useEffect, useState } from "react";
import { unexpectedErrorHandler } from "@common/util/error";

interface TextEditorControlsProps {
    allowSaving: boolean;
    /**
     * Called when the save button is clicked. May return a promise resolving
     * to false to indicate that the save was cancelled.
     */
    onSave?: () => void | Promise<boolean>;
}

const EditorControls: React.FC<TextEditorControlsProps> = ({
    allowSaving,
    onSave,
}) => {
    const close = () => {
        if (window.opener) {
            // When the editor is created using a window, it can simply be closed using
            // window.close in the child window.
            window.close();
        } else {
            // When the editor is created using an iframe, we must notify the parent
            // window to let it remove the iframe.
            window["doClose"]();
        }
    };

    const [saving, setSaving] = useState(false);

    const save = async () => {
        setSaving(true);
        if (onSave) {
            try {
                const result = await onSave();
                if (result === false) setSaving(false);
            } catch (e) {
                setSaving(false);
                throw e;
            }
        }
    };

    const handleMessage = (e: MessageEvent) => {
        if (e.data.action == "save-callback") {
            setSaving(false);
        }
    };

    useEffect(() => {
        window.addEventListener("message", handleMessage);
        return () => window.removeEventListener("message", handleMessage);
    }, []);

    return (
        <div className="p-3">
            <button className="btn btn-secondary" onClick={close}>
                Close
            </button>
            {allowSaving && (
                <button
                    className="btn btn-primary float-end"
                    onClick={() => {
                        save().catch(unexpectedErrorHandler("Failed to save"));
                    }}
                    disabled={saving}
                >
                    {saving ? (
                        <div className="spinner-border" role="status" />
                    ) : (
                        <span>Save</span>
                    )}
                </button>
            )}
        </div>
    );
};

export default EditorControls;
