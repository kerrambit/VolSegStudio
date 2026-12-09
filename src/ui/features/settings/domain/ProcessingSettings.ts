/**
 * Copyright (c) 2025-now VolSegStudio contributors, licensed under MIT, See LICENSE file for more info.
 *
 * @author Marek Eibel
 */

import type { DownsamplingStrategy } from "../../processing/downsampling/domain/DownsamplingStrategy";
import type { ResolutionLevel } from "../../processing/resolution/domain/ResolutionLevel";
import type { SerializatorType } from "../../processing/serializator/domain/SerializatorType";
import type { PerFormatProcessingSettingsEntry } from "./PerFormatProcessingSettingsEntry";

export type ProcessingSettings = {
    global: {
        onLoadProcessing: boolean;
        exportProcessing: {
            serializatorType: SerializatorType;
            volumeDownsamplingStrategy: DownsamplingStrategy;
            segmentationDownsamplingStrategy: DownsamplingStrategy;
            resolution: ResolutionLevel;
        };
    };
    perFormat: PerFormatProcessingSettingsEntry[];
};
