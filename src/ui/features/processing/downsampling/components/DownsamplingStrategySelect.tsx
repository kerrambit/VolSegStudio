/**
 * Copyright (c) 2025-now VolSegStudio contributors, licensed under MIT, See LICENSE file for more info.
 *
 * @author Marek Eibel
 */

import { Select } from "@mantine/core";
import {
    getDownsamplingStrategyOptions,
    type DownsamplingStrategy,
} from "../domain/DownsamplingStrategy";

type DownsamplingStrategySelectProps = {
    label: string;
    description?: string;
    value: DownsamplingStrategy;
    onChange: (strategy: DownsamplingStrategy) => void;
    disabled?: boolean;
};

export function DownsamplingStrategySelect(props: DownsamplingStrategySelectProps) {
    const downsamplingStrategyOptions = getDownsamplingStrategyOptions();
    const downsamplingStrategyData = downsamplingStrategyOptions.map((option) => ({
        value: option,
        label: option === "null" ? "no_downsampling" : option,
    }));

    // Render the component.
    return (
        <Select
            label={props.label}
            description={props.description}
            title="Select strategy."
            data={downsamplingStrategyData}
            value={props.value}
            allowDeselect={false}
            onChange={(value) => {
                if (value !== null) {
                    props.onChange(value);
                }
            }}
            placeholder="Select a strategy..."
            size="sm"
            disabled={props.disabled === undefined ? false : props.disabled}
            comboboxProps={{
                withinPortal: true,
                zIndex: 10000,
            }}
        />
    );
}
