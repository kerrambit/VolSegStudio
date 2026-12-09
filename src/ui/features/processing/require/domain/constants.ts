/**
 * Copyright (c) 2025-now VolSegStudio contributors, licensed under MIT, See LICENSE file for more info.
 *
 * @author Marek Eibel
 */

import type { DownsamplingStrategy } from "../../downsampling/domain/DownsamplingStrategy";
import type { ResolutionLevel } from "../../resolution/domain/ResolutionLevel";
import type { SerializatorType } from "../../serializator/domain/SerializatorType";

export const DEFAULT_REQUIRES_PROCESSING_DOWNSAMPLING_STRATEGY: DownsamplingStrategy =
    "null";

export const DEFAULT_REQUIRES_PROCESSING_SEGMENTATION_DOWNSAMPLING_STRATEGY: DownsamplingStrategy =
    "null";

export const DEFAULT_REQUIRES_PROCESSING_RESOLUTION_LEVEL: ResolutionLevel = "original";

export const DEFAULT_REQUIRES_PROCESSING_SERIALIZATOR_TYPE: SerializatorType = "mrc";
