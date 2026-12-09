/**
 * Copyright (c) 2025-now VolSegStudio contributors, licensed under MIT, See LICENSE file for more info.
 *
 * @author Marek Eibel
 */

import { useCallback } from "react";
import { pickFilesIndicesByResolution } from "../../resolution/domain/pickFileByResolution";
import {
    getFilenameWithoutExtension,
    getFileSizeInBytes,
} from "../../../../utils/fileDataUtils";
import { useProcessingSettings } from "../../../settings/hooks/useProcessingSettings";
import { checkRequiresProcessing } from "../../../assets/domain/assetsDefinitions";
import { loggerUi } from "../../../logger/services/UiLoggingService";
import { useStartFileProcessing } from "../../hooks/useStartFileProcessing";
import { parseChannelIndex } from "../../channels/domain/parseChannelIndex";
import {
    addProcessedAssets,
    readProcessedAssets,
    type ProcessedAssetChoice,
} from "../../domain/processedAssetsHandling";
import { PREVIEW_DOWNSAMPLING_SIZE_THRESHOLD } from "../../preview/domain/constants";
import { useStartPreviewFileProcessing } from "../../preview/hooks/useStartPreviewFileProcessing";

export function useStartFileRequiredProcessing() {
    // Use processing settings.
    const { getPerFormatProcessingSettings } = useProcessingSettings();

    // Use processing.
    const { startFileProcessing } = useStartFileProcessing();
    const { startPreviewFileProcessing } = useStartPreviewFileProcessing();

    const startFileRequiredProcessing = useCallback(
        async (
            path: string,
            asset: ManagedAsset,
            assetType: "Volume" | "Segmentation",
            relativePath: string,
        ) => {
            if (!checkRequiresProcessing(asset.extension)) {
                loggerUi.warn(
                    `Processing for file <${asset.name}> won't be run, as the format does not require processing.`,
                );
                return;
            }

            const requireSetting = getPerFormatProcessingSettings(
                asset.extension,
            ).requireProcessing;
            const serializer = getPerFormatProcessingSettings(asset.extension)
                .requireProcessing.serializatorType;

            await startFileProcessing(
                path,
                asset,
                assetType,
                {
                    volume_downsampling_strategy:
                        requireSetting.volumeDownsamplingStrategy,
                    segmentation_downsampling_strategy:
                        requireSetting.segmentationDownsamplingStrategy,
                    volume_serializer: serializer,
                    segmentation_mask_serializer: serializer,
                    segmentation_volume_serializer: serializer,
                    segmentation_mesh_serializer: serializer,
                    bundling_approach: "null",
                },
                async (resultPaths, job) => {
                    const outputFiles = await readProcessedAssets(resultPaths, job);
                    if (!outputFiles) {
                        return;
                    }

                    const indices = pickFilesIndicesByResolution(
                        outputFiles,
                        requireSetting.resolution,
                    );

                    if (!indices) {
                        loggerUi.warn(
                            `Handling required processing for ${asset.name}: no files were picked as none of processed filenames contained resolution tag!`,
                        );
                        return;
                    }

                    const originalNameWithoutExtension =
                        getFilenameWithoutExtension(asset.name) ?? asset.name;

                    const choices: ProcessedAssetChoice[] =
                        indices.length === 1
                            ? [
                                  {
                                      assetIndex: indices[0],
                                      relativePath: relativePath,
                                      name: `${originalNameWithoutExtension}.${serializer}`,
                                      hidden: false,
                                      kind: "NecessaryConversion",
                                      notify: true,
                                  },
                              ]
                            : indices.map((i) => {
                                  const channel = parseChannelIndex(outputFiles[i].name);

                                  return {
                                      assetIndex: i,
                                      relativePath: relativePath,
                                      name: `${originalNameWithoutExtension}_channel${
                                          channel !== undefined
                                              ? channel
                                              : crypto.randomUUID()
                                      }.${serializer}`,
                                      hidden: false,
                                      kind: "NecessaryConversion",
                                      notify: true,
                                  };
                              });

                    const addedAssets = await addProcessedAssets(
                        job,
                        outputFiles,
                        choices,
                    );

                    for (const { newAsset, fileData } of addedAssets) {
                        if (
                            getFileSizeInBytes(fileData) >
                            PREVIEW_DOWNSAMPLING_SIZE_THRESHOLD
                        ) {
                            await startPreviewFileProcessing(
                                fileData.path,
                                newAsset,
                                newAsset.type === "Segmentation"
                                    ? "Segmentation"
                                    : "Volume",
                                relativePath,
                                asset.extension,
                            );
                        }
                    }
                },
            );
        },
        [getPerFormatProcessingSettings, startFileProcessing, startPreviewFileProcessing],
    );

    return {
        /**
         * Function starts required processing of a file. Does not change regime.
         */
        startFileRequiredProcessing,
    };
}
