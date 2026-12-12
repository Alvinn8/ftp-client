import * as React from "react";
import {
    NbtCompound,
    NbtString,
    NbtTag,
    NumberNbtTag,
} from "@common/nbt/nbtTags";
import { UiNbtKey } from "./nbtParts";
import NbtTagContainer from "./NbtTagContainer";
import UiNbtTag from "./UiNbtTag";
import {
    CompoundParentData,
    contextMenuForCompound,
    ParentData,
} from "./nbtContextMenu";
import BedrockExperiments from "./BedrockExperiments";
interface UiNbtCompoundtProps {
    nbtCompound: NbtCompound;
    root: boolean;
    parent: ParentData;
    bedrockLevelDat?: boolean;
    children?: React.ReactNode;
}

interface UiNbtCompoundtState {
    open: boolean;
    bedrockExperimentsOpen: boolean;
}

export default class UiNbtCompound extends React.Component<
    UiNbtCompoundtProps,
    UiNbtCompoundtState
> {
    constructor(props: UiNbtCompoundtProps) {
        super(props);
        this.state = {
            open: props.root,
            bedrockExperimentsOpen: false,
        };
    }

    render() {
        let emptyText: React.ReactNode | null = null;
        if (this.props.nbtCompound.getKeys().length <= 0) {
            emptyText = <span style={{ fontStyle: "italic" }}>empty</span>;
        }
        const reRenderUi = this.forceUpdate.bind(this);
        // Check if this is a Bedrock level.dat and we are the "experiments" compound.
        const isBedrockExperiments =
            this.props.bedrockLevelDat &&
            (this.props.parent as CompoundParentData | null)?.key ===
                "experiments";
        return (
            <div className="text-nowrap" style={{ marginLeft: "-24px" }}>
                <div
                    className="d-inline-block p-1 arrow"
                    onClick={this.toggleOpen.bind(this)}
                >
                    <i
                        className={
                            "bi bi-chevron-" +
                            (this.state.open ? "down" : "right")
                        }
                    ></i>
                </div>
                {this.props.children != null && (
                    <NbtTagContainer
                        label={null}
                        populator={contextMenuForCompound(
                            this.props.nbtCompound,
                            this.props.parent,
                            reRenderUi,
                        )}
                    >
                        {this.props.children}
                    </NbtTagContainer>
                )}
                {!this.state.open && isItemLike(this.props.nbtCompound) && (
                    <>{itemPreview(this.props.nbtCompound, reRenderUi)}</>
                )}
                {!this.state.open &&
                    emptyText != null &&
                    !isBedrockExperiments && (
                        <span>
                            <span>: </span>
                            {emptyText}
                        </span>
                    )}
                {isBedrockExperiments && (
                    <button
                        className="btn btn-primary btn-sm"
                        onClick={() =>
                            this.setState({ bedrockExperimentsOpen: true })
                        }
                    >
                        Edit Experiments
                    </button>
                )}
                {this.state.bedrockExperimentsOpen && (
                    <BedrockExperiments
                        experimentsNbt={this.props.nbtCompound}
                        onChange={reRenderUi}
                        onClose={() =>
                            this.setState({ bedrockExperimentsOpen: false })
                        }
                    />
                )}
                {this.state.open && (
                    <div className="ms-4">
                        {this.props.nbtCompound.getKeys().map((key, index) => (
                            <div className="ms-3" key={key}>
                                <UiNbtTag
                                    tag={this.props.nbtCompound.get(key)!}
                                    root={this.props.root && key == "Data"}
                                    parent={{
                                        parent: this.props.nbtCompound,
                                        key,
                                        reRenderUi,
                                    }}
                                    bedrockLevelDat={this.props.bedrockLevelDat}
                                >
                                    <UiNbtKey name={key} />
                                </UiNbtTag>
                            </div>
                        ))}
                        {emptyText != null && (
                            <div className="ms-3">{emptyText}</div>
                        )}
                    </div>
                )}
            </div>
        );
    }

    toggleOpen() {
        this.setState({
            open: !this.state.open,
        });
    }
}

function isItemLike(nbtCompound: NbtCompound): boolean {
    const knownKeys = [
        "id",
        "count",
        "damage",
        "tag",
        "components",
        "slot",
    ].map((x) => x.toLowerCase());
    for (const key of nbtCompound.getKeys()) {
        if (knownKeys.includes(key.toLowerCase())) {
            continue;
        }
        if (key.toLowerCase() === "item") {
            const itemTag = nbtCompound.get("item");
            if (itemTag instanceof NbtCompound) {
                return isItemLike(itemTag);
            }
        }
        return false;
    }
    return true;
}

function itemPreview(nbt: NbtCompound, reRenderParent: () => void) {
    const tryGet = (
        compound: NbtCompound,
        ...keys: string[]
    ): [NbtTag | null, CompoundParentData | null] => {
        const subItem = compound.get("Item") ?? compound.get("item");
        if (subItem instanceof NbtCompound) {
            const subValue = tryGet(subItem, ...keys);
            if (subValue[0] != null) {
                return subValue;
            }
        }
        for (const key of keys) {
            const val = compound.get(key);
            if (val != null) {
                return [
                    val,
                    { parent: compound, key, reRenderUi: reRenderParent },
                ];
            }
        }
        return [null, null];
    };
    const [count, countParentData] = tryGet(nbt, "Count", "count");
    const [slot, slotParentData] = tryGet(nbt, "Slot", "slot");
    const [id, idParentData] = tryGet(nbt, "id", "Id", "item", "Item");
    console.log(id);
    if (!id) {
        return null;
    }
    return (
        <span>
            {count instanceof NumberNbtTag && (
                <>
                    <UiNbtTag
                        tag={count}
                        parent={countParentData}
                        root={false}
                    />
                    <span>x</span>
                </>
            )}
            {id instanceof NbtString && (
                <UiNbtTag tag={id} parent={idParentData} root={false} />
            )}
            {slot instanceof NumberNbtTag && (
                <span>
                    {"(slot"}
                    <UiNbtTag tag={slot} parent={slotParentData} root={false} />
                    {")"}
                </span>
            )}
        </span>
    );
}
