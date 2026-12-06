/**
 * Copyright (c) 2025-now VolSegStudio contributors, licensed under MIT, See LICENSE file for more info.
 *
 * @author Marek Eibel
 */

import { useCallback } from "react";
import { pickFilesIndicesByResolution } from "../../resolution/domain/pickFileByResolution";
import { getHighestPossibleResolution } from "../../resolution/domain/ResolutionLevel";
import { getFilenameWithoutExtension } from "../../../../utils/fileDataUtils";
import { useProcessingSettings } from "../../../settings/hooks/useProcessingSettings";
import { checkRequiresProcessing } from "../../../assets/domain/assetsDefinitions";
import { loggerUi } from "../../../logger/services/UiLoggingService";
import { useStartFileProcessing } from "../../hooks/useStartFileProcessing";
import { parseChannelIndex } from "../../channels/domain/parseChannelIndex";

export function useStartFileRequiredProcessing() {
    // Use processing settings.
    const { getPerFormatProcessingSettings } = useProcessingSettings();

    // Use processing.
    const { startFileProcessing } = useStartFileProcessing();

    const startFileRequiredProcessing = useCallback(
        async (
            file: FileData,
            type: "Volume" | "Segmentation",
            asset: ManagedAsset,
            relativePath: string,
        ) => {
            if (!checkRequiresProcessing(file.extension)) {
                loggerUi.warn(
                    `Processing for file <${file.name}> won't be run, as the format does not require processing.`,
                );
                return;
            }

            // Per-format settings of the preview processing.
            const requireSetting = getPerFormatProcessingSettings(
                file.extension,
            ).requireProcessing;

            await startFileProcessing(
                file,
                type === "Segmentation" ? "Segmentation" : "Volume",
                {
                    volume_downsampling_strategy:
                        requireSetting.volumeDownsamplingStrategy,
                    segmentation_downsampling_strategy:
                        requireSetting.segmentationDownsamplingStrategy,
                    volume_serializer: "bcif",
                    segmentation_mask_serializer: "bcif",
                    segmentation_volume_serializer: "bcif",
                    segmentation_mesh_serializer: "bcif",
                    bundling_approach: "null",
                },
                "Asset",
                asset.id,
                (outputFiles: FileData[]) => {
                    if (!outputFiles || outputFiles.length === 0) {
                        loggerUi.warn(
                            `Handling required processing for ${asset.name}: no files were picked as output files array is empty!`,
                        );
                        return [];
                    }

                    const biggestIndices = pickFilesIndicesByResolution(
                        outputFiles,
                        getHighestPossibleResolution(true),
                    );

                    if (!biggestIndices) {
                        loggerUi.warn(
                            `Handling required processing for ${asset.name}: no files were picked as no file name contained resolution tag!`,
                        );
                        return [];
                    }

                    const originalNameWithoutExtension =
                        getFilenameWithoutExtension(asset.name) ?? asset.name;

                    if (biggestIndices.length === 1) {
                        return [
                            {
                                assetIndex: biggestIndices[0],
                                relativePath: relativePath,
                                name: `${originalNameWithoutExtension}}.bcif`,
                                hidden: false,
                                kind: "NecessaryConversion",
                                notify: true,
                            },
                        ];
                    }

                    return biggestIndices.map((i) => {
                        const channel = parseChannelIndex(outputFiles[i].name);

                        return {
                            assetIndex: i,
                            relativePath: relativePath,
                            name: `${originalNameWithoutExtension}_channel${
                                channel !== undefined ? channel : crypto.randomUUID()
                            }.bcif`,
                            hidden: false,
                            kind: "NecessaryConversion",
                            notify: true,
                        };
                    });
                },
            );
        },
        [getPerFormatProcessingSettings, startFileProcessing],
    );

    return {
        /**
         * Function starts required processing of a file. Does not change regime.
         */
        startFileRequiredProcessing,
    };
}
