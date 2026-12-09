/**
 * Copyright (c) 2025-now VolSegStudio contributors, licensed under MIT, See LICENSE file for more info.
 *
 * @author Marek Eibel
 */

import { useCallback } from "react";
import { pickFilesIndicesByResolution } from "../../resolution/domain/pickFileByResolution";
import { getFilenameWithoutExtension } from "../../../../utils/fileDataUtils";
import { useProcessingSettings } from "../../../settings/hooks/useProcessingSettings";
import { loggerUi } from "../../../logger/services/UiLoggingService";
import { useStartFileProcessing } from "../../hooks/useStartFileProcessing";
import { parseChannelIndex } from "../../channels/domain/parseChannelIndex";
import {
    addProcessedAssets,
    readProcessedAssets,
    type ProcessedAssetChoice,
} from "../../domain/processedAssetsHandling";
import { checkOffersProcessing } from "../../../assets/domain/assetsDefinitions";

export function useStartOnLoadFileProcessing() {
    // Use processing settings.
    const { getPerFormatProcessingSettings } = useProcessingSettings();

    // Use processing.
    const { startFileProcessing } = useStartFileProcessing();

    const startFileOnLoadProcessing = useCallback(
        async (
            path: string,
            asset: ManagedAsset,
            assetType: "Volume" | "Segmentation",
            relativePath: string,
        ) => {
            if (!checkOffersProcessing(asset.extension)) {
                loggerUi.warn(
                    `File on-load processing for file <${asset.name}> is not possible, as the format does not support processing!`,
                );
                return;
            }

            const exportSetting = getPerFormatProcessingSettings(
                asset.extension,
            ).exportProcessing;
            const serializer = getPerFormatProcessingSettings(asset.extension)
                .exportProcessing.serializatorType;

            await startFileProcessing(
                path,
                asset,
                assetType,
                {
                    volume_downsampling_strategy:
                        exportSetting.volumeDownsamplingStrategy,
                    segmentation_downsampling_strategy:
                        exportSetting.segmentationDownsamplingStrategy,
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
                        exportSetting.resolution,
                    );

                    if (!indices) {
                        loggerUi.warn(
                            `Handling on-load processing for ${asset.name}: no files were picked as none of processed filenames contained resolution tag!`,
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
                                      kind: "OnLoad",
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
                                      kind: "OnLoad",
                                      notify: true,
                                  };
                              });

                    await addProcessedAssets(job, outputFiles, choices);
                },
            );
        },
        [getPerFormatProcessingSettings, startFileProcessing],
    );

    return {
        /**
         * Function starts on-load processing of a file. Does not change regime.
         */
        startFileOnLoadProcessing,
    };
}
