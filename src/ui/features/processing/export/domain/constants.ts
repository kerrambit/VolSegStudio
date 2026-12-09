/**
 * Copyright (c) 2025-now VolSegStudio contributors, licensed under MIT, See LICENSE file for more info.
 *
 * @author Marek Eibel
 */

import type { DownsamplingStrategy } from "../../downsampling/domain/DownsamplingStrategy";
import type { ResolutionLevel } from "../../resolution/domain/ResolutionLevel";
import type { SerializatorType } from "../../serializator/domain/SerializatorType";

export const DEFAULT_EXPORT_DOWNSAMPLING_STRATEGY: DownsamplingStrategy = "nearest"; // TODO: until volsegtools crashed on non-nearest strategy, otherwise tricubic

export const DEFAULT_EXPORT_SEGMENTATION_DOWNSAMPLING_STRATEGY: DownsamplingStrategy =
    "nearest";

export const DEFAULT_EXPORT_RESOLUTION_LEVEL: ResolutionLevel = "low"; // TODO: nearest high now crashes, use low temporarily

export const DEFAULT_EXPORT_SERIALIZATOR_TYPE: SerializatorType = "mrc";
