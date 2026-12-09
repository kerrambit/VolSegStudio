/**
 * Copyright (c) 2025-now VolSegStudio contributors, licensed under MIT, See LICENSE file for more info.
 *
 * @author Marek Eibel
 */

import type { DownsamplingStrategy } from "../../processing/downsampling/domain/DownsamplingStrategy";
import type { ResolutionLevel } from "../../processing/resolution/domain/ResolutionLevel";
import type { SerializatorType } from "../../processing/serializator/domain/SerializatorType";

export type PerFormatProcessingSettingsEntry = {
    extension: string;
    requireProcessing: {
        serializatorType: SerializatorType;
        volumeDownsamplingStrategy: DownsamplingStrategy;
        segmentationDownsamplingStrategy: DownsamplingStrategy;
        resolution: ResolutionLevel;
    };
    previewProcessing: {
        serializatorType: SerializatorType;
        volumeDownsamplingStrategy: DownsamplingStrategy;
        segmentationDownsamplingStrategy: DownsamplingStrategy;
        resolution: ResolutionLevel;
    };
    exportProcessing: {
        serializatorType: SerializatorType;
        volumeDownsamplingStrategy: DownsamplingStrategy;
        segmentationDownsamplingStrategy: DownsamplingStrategy;
        resolution: ResolutionLevel;
    };
};
