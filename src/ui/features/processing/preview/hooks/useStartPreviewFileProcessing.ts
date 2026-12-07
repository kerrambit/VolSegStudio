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
} from "../../domain/processedAssetsHandling";
import type { ProcessedAssetChoice } from "../../domain/ProcessingJob";

export function useStartPreviewFileProcessing() {
    // Use processing settings.
    const { getPerFormatProcessingSettings } = useProcessingSettings();

    // Use file processing.
    const { startFileProcessing } = useStartFileProcessing();

    const startPreviewFileProcessing = useCallback(
        async (
            file: FileData,
            assetType: "Volume" | "Segmentation",
            asset: ManagedAsset,
            relativePath: string,
        ) => {
            if (!checkOffersProcessing(file.extension)) {
                loggerUi.warn(
                    `File preview processing for file <${file.name}> is not possible, as the format does not support processing.`,
                );
                return;
            }

            // Per-format settings of the preview processing.
            const previewSettings = getPerFormatProcessingSettings(
                file.extension,
            ).previewProcessing;

            const serializer = getPerFormatProcessingSettings(file.extension)
                .previewProcessing.serializatorType;

            await startFileProcessing(
                file,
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
                asset.id,
                async (resultPaths, job) => {
                    const outputFiles = await readProcessedAssets(resultPaths, job);
                    if (!outputFiles) {
                        return;
                    }

                    const smallestIndices = pickFilesIndicesByResolution(
                        outputFiles,
                        previewSettings.resolution,
                    );

                    if (!smallestIndices) {
                        loggerUi.warn(
                            `Handling preview processing for ${asset.name}: no files were picked as no file name contained resolution tag!`,
                        );
                        return;
                    }

                    // Name the preview same as the original file, with a "(Preview quality N)" suffix. N is incremented for each existing preview of the same original.
                    const previewQualityIndex = asset.children.length + 1;

                    const choices: ProcessedAssetChoice[] = smallestIndices.map((i) => {
                        const originalNameWithoutExtension =
                            getFilenameWithoutExtension(outputFiles[i].name) ??
                            outputFiles[i].name;
                        const previewName = `${originalNameWithoutExtension} (Preview quality ${previewQualityIndex}).${serializer}`;

                        return {
                            assetIndex: i,
                            relativePath: relativePath,
                            name: previewName,
                            hidden: true,
                            kind: "Preview",
                            notify: false,
                        };
                    });

                    await addProcessedAssets(job, outputFiles, choices);
                },
            );
        },
        [getPerFormatProcessingSettings, startFileProcessing],
    );

    return { startPreviewFileProcessing };
}
