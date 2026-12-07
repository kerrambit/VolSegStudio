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
} from "../../domain/processedAssetsHandling";
import type { ProcessedAssetChoice } from "../../domain/ProcessingJob";

export function useStartOnLoadFileProcessing() {
    // Use processing settings.
    const { getPerFormatProcessingSettings } = useProcessingSettings();

    // Use processing.
    const { startFileProcessing } = useStartFileProcessing();

    const startFileOnLoadProcessing = useCallback(
        async (
            file: FileData,
            type: "Volume" | "Segmentation",
            asset: ManagedAsset,
            relativePath: string,
        ) => {
            const serializer = getPerFormatProcessingSettings(file.extension)
                .exportProcessing.serializatorType;

            await startFileProcessing(
                file,
                type === "Segmentation" ? "Segmentation" : "Volume",
                {
                    volume_downsampling_strategy: getPerFormatProcessingSettings(
                        file.extension,
                    ).exportProcessing.volumeDownsamplingStrategy,
                    segmentation_downsampling_strategy: getPerFormatProcessingSettings(
                        file.extension,
                    ).exportProcessing.segmentationDownsamplingStrategy,
                    volume_serializer: serializer,
                    segmentation_mask_serializer: serializer,
                    segmentation_volume_serializer: serializer,
                    segmentation_mesh_serializer: serializer,
                    bundling_approach: "null",
                },
                asset.id,
                async (resultPaths, job) => {
                    const outputFiles = await readProcessedAssets(resultPaths, job);
                    if (!outputFiles) {
                        return;
                    }

                    const chosenIndices = pickFilesIndicesByResolution(
                        outputFiles,
                        getPerFormatProcessingSettings(file.extension).exportProcessing
                            .resolution,
                    );

                    if (!chosenIndices) {
                        loggerUi.warn(
                            `Handling processing for new added asset ${asset.name}: no files were picked as no file name contained resolution tag!`,
                        );
                        return;
                    }

                    const originalNameWithoutExtension =
                        getFilenameWithoutExtension(file.name) ?? file.name;

                    const choices: ProcessedAssetChoice[] =
                        chosenIndices.length === 1
                            ? [
                                  {
                                      assetIndex: chosenIndices[0],
                                      relativePath: relativePath,
                                      name: `${originalNameWithoutExtension}.${serializer}`,
                                      hidden: false,
                                      kind: "OnLoad",
                                      notify: true,
                                  },
                              ]
                            : chosenIndices.map((i) => {
                                  const channel = parseChannelIndex(outputFiles[i].name);

                                  return {
                                      assetIndex: i,
                                      relativePath: relativePath,
                                      name: `${originalNameWithoutExtension}_channel${
                                          channel ? channel : crypto.randomUUID()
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
