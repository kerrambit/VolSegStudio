/**
 * Copyright (c) 2025-now VolSegStudio contributors, licensed under MIT, See LICENSE file for more info.
 *
 * @author Marek Eibel
 */

import { useCallback } from "react";
import { pickFilesIndicesByResolution } from "../../resolution/domain/pickFileByResolution";
import { getFilenameWithoutExtension } from "../../../../utils/fileDataUtils";
import { useProcessingSettings } from "../../../settings/hooks/useProcessingSettings";
import { checkOffersProcessing } from "../../../assets/domain/assetsDefinitions";
import { loggerUi } from "../../../logger/services/UiLoggingService";
import { useStartFileProcessing } from "../../hooks/useStartFileProcessing";
import {
    addProcessedAssets,
    readProcessedAssets,
    type ProcessedAssetChoice,
} from "../../domain/processedAssetsHandling";
import { pushWarningNotification } from "../../../notifications/services/NotificationService";

export function useStartPreviewFileProcessing() {
    // Use processing settings.
    const { getPerFormatProcessingSettings } = useProcessingSettings();

    // Use file processing.
    const { startFileProcessing } = useStartFileProcessing();

    const startPreviewFileProcessing = useCallback(
        async (
            path: string,
            asset: ManagedAsset,
            assetType: "Volume" | "Segmentation",
            relativePath: string,
            extensionForPreviewSettings?: string,
        ) => {
            if (!checkOffersProcessing(asset.extension)) {
                loggerUi.warn(
                    `File preview processing for file <${asset.name}> is not possible, as the format does not support processing!`,
                );
                return;
            }

            const previewSettings = getPerFormatProcessingSettings(
                extensionForPreviewSettings ?? asset.extension,
            ).previewProcessing;
            const serializer = previewSettings.serializatorType;

            await startFileProcessing(
                path,
                asset,
                assetType,
                {
                    volume_downsampling_strategy:
                        previewSettings.volumeDownsamplingStrategy,
                    segmentation_downsampling_strategy:
                        previewSettings.segmentationDownsamplingStrategy,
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
                        previewSettings.resolution,
                    );

                    if (!indices) {
                        loggerUi.warn(
                            `Handling preview processing for ${asset.name}: no files were picked as none of processed filenames contained resolution tag!`,
                        );
                        return;
                    }

                    if (indices.length > 1) {
                        pushWarningNotification(
                            `Application is not able to process multichannel preview quality for file "${asset.name}".`,
                        );
                        loggerUi.warn(
                            `Application is not able to process multichannel preview quality for file <${asset.name}>.`,
                        );
                        return;
                    }

                    const originalNameWithoutExtension =
                        getFilenameWithoutExtension(asset.name) ?? asset.name;

                    const choices: ProcessedAssetChoice[] = [
                        {
                            assetIndex: indices[0],
                            relativePath: relativePath,
                            name: `${originalNameWithoutExtension} (Preview quality).${serializer}`,
                            hidden: true,
                            kind: "Preview",
                            notify: false,
                        },
                    ];

                    await addProcessedAssets(job, outputFiles, choices);
                },
            );
        },
        [getPerFormatProcessingSettings, startFileProcessing],
    );

    return { startPreviewFileProcessing };
}
