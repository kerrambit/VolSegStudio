/**
 * Copyright (c) 2025-now VolSegStudio contributors, licensed under MIT, See LICENSE file for more info.
 *
 * @author Marek Eibel
 */

import { useCallback } from "react";
import { useFileMappingsStore } from "../../workspace/stores/fileMappingsStore";
import { useManagedAssetsStore } from "../stores/managedAssetsStore";
import { useStartPreviewFileProcessing } from "../../processing/preview/hooks/useStartPreviewFileProcessing";
import { useStartFileRequiredProcessing } from "../../processing/require/hooks/useStartFileRequiredProcessing";
import type { AddLocalAssetDialogueReturnType } from "../components/AddLocalAssetDialogueContent";
import {
    pushErrorNotification,
    pushWarningNotification,
} from "../../notifications/services/NotificationService";
import { loggerUi } from "../../logger/services/UiLoggingService";
import {
    getFilenameWithoutExtension,
    getFileSizeInBytes,
} from "../../../utils/fileDataUtils";
import {
    MINIMAL_FILE_SIZE_TO_PROCESS_IN_BYTES,
    MINIMAL_FILE_SIZE_TO_PROCESS_IN_BYTES_AS_STRING,
} from "../../processing/domain/constants";
import { PREVIEW_DOWNSAMPLING_SIZE_THRESHOLD } from "../../processing/preview/domain/constants";
import { useProcessingSettings } from "../../settings/hooks/useProcessingSettings";
import { pickFilesIndicesByResolution } from "../../processing/resolution/domain/pickFileByResolution";
import { useWindowsStore } from "../../viewer/windows/stores/WindowsStore";
import { useStartFileProcessing } from "../../processing/hooks/useStartFileProcessing";
import { parseChannelIndex } from "../../processing/channels/domain/parseChannelIndex";
import {
    addProcessedAssets,
    readProcessedAssets,
} from "../../processing/domain/processedAssetsHandling";
import type { ProcessedAssetChoice } from "../../processing/domain/ProcessingJob";

export function useAddLocalAssets() {
    // Use managed assets.
    const addLocalAsset = useManagedAssetsStore((state) => state.addLocalAsset);

    // Use file mappings.
    const resolveAndStoreMapping = useFileMappingsStore(
        (state) => state.resolveAndStoreMapping,
    );

    // Use processing.
    const { startFileProcessing } = useStartFileProcessing();
    const { startFileRequiredProcessing } = useStartFileRequiredProcessing();
    const { startPreviewFileProcessing } = useStartPreviewFileProcessing();

    // Use processing settings.
    const { getPerFormatProcessingSettings } = useProcessingSettings();

    // Opens a dialogue to add local assets and processes the chosen files.
    const handleAddLocalAssets = useCallback(
        async (result: AddLocalAssetDialogueReturnType) => {
            for (const { file, offersProcessing, requiresProcessing } of result.files) {
                // Add new managed asset.
                const newAsset = addLocalAsset(
                    file,
                    result.relativePath,
                    result.type,
                    requiresProcessing || result.onLoadProcessing,
                );

                if (!newAsset) {
                    pushErrorNotification(
                        `Asset "${result.relativePath}${file.name}" already exists!`,
                    );
                    continue;
                }

                // Resolve and store the file mapping for the newly created asset.
                const resolvedPath = await resolveAndStoreMapping(newAsset.id, file.path);
                if (!resolvedPath) {
                    pushErrorNotification(
                        `Failed to store file mapping for asset "${result.relativePath}${file.name}"! Export and further processing of this asset may not work.`,
                    );
                    loggerUi.error(
                        `Failed to store file mapping for asset "${result.relativePath}${file.name}"!`,
                    );
                }

                // Large volume assets which offer processing are automatically downsampled into a preview using the nearest algorithm.
                const contentSizeInBytes = getFileSizeInBytes(file);

                if (
                    contentSizeInBytes < MINIMAL_FILE_SIZE_TO_PROCESS_IN_BYTES &&
                    requiresProcessing
                ) {
                    pushWarningNotification(
                        `File "${file.name}" requires processing, but its size is too small (< ${MINIMAL_FILE_SIZE_TO_PROCESS_IN_BYTES_AS_STRING}) to use standart processing. Therefore, the file will be skipped.`,
                    );
                    continue;
                }

                const isProcessableType =
                    result.type === "Volume" || result.type === "Segmentation";

                const shouldProcess =
                    isProcessableType &&
                    ((offersProcessing &&
                        contentSizeInBytes > PREVIEW_DOWNSAMPLING_SIZE_THRESHOLD) ||
                        requiresProcessing ||
                        result.onLoadProcessing);

                if (!shouldProcess) {
                    continue;
                }

                // On load processing has biggest priority.
                if (result.onLoadProcessing) {
                    const serializer = getPerFormatProcessingSettings(file.extension)
                        .exportProcessing.serializatorType;

                    await startFileProcessing(
                        file,
                        result.type === "Segmentation" ? "Segmentation" : "Volume",
                        {
                            volume_downsampling_strategy: getPerFormatProcessingSettings(
                                file.extension,
                            ).exportProcessing.volumeDownsamplingStrategy,
                            segmentation_downsampling_strategy:
                                getPerFormatProcessingSettings(file.extension)
                                    .exportProcessing.segmentationDownsamplingStrategy,
                            volume_serializer: serializer,
                            segmentation_mask_serializer: serializer,
                            segmentation_volume_serializer: serializer,
                            segmentation_mesh_serializer: serializer,
                            bundling_approach: "null",
                        },
                        newAsset.id,
                        async (resultPaths, job) => {
                            const outputFiles = await readProcessedAssets(
                                resultPaths,
                                job,
                            );
                            if (!outputFiles) {
                                return;
                            }

                            const chosenIndices = pickFilesIndicesByResolution(
                                outputFiles,
                                getPerFormatProcessingSettings(file.extension)
                                    .exportProcessing.resolution,
                            );

                            if (!chosenIndices) {
                                loggerUi.warn(
                                    `Handling processing for new added asset ${newAsset.name}: no files were picked as no file name contained resolution tag!`,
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
                                              relativePath: result.relativePath,
                                              name: `${originalNameWithoutExtension}.${serializer}`,
                                              hidden: false,
                                              kind: "OnLoad",
                                              notify: true,
                                          },
                                      ]
                                    : chosenIndices.map((i) => {
                                          const channel = parseChannelIndex(
                                              outputFiles[i].name,
                                          );

                                          return {
                                              assetIndex: i,
                                              relativePath: result.relativePath,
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

                    useWindowsStore.getState().openWindow("processing-jobs");
                } else if (requiresProcessing) {
                    await startFileRequiredProcessing(
                        file,
                        result.type === "Segmentation" ? "Segmentation" : "Volume",
                        newAsset,
                        result.relativePath,
                    );
                } else {
                    await startPreviewFileProcessing(
                        file,
                        result.type === "Segmentation" ? "Segmentation" : "Volume",
                        newAsset,
                        result.relativePath,
                    );
                }
            }
        },
        [
            addLocalAsset,
            resolveAndStoreMapping,
            startFileProcessing,
            startFileRequiredProcessing,
            startPreviewFileProcessing,
            getPerFormatProcessingSettings,
        ],
    );

    return { handleAddLocalAssets };
}
