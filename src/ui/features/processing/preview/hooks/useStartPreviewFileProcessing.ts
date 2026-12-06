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
                "Asset",
                asset.id,
                (outputFiles: FileData[]) => {
                    if (!outputFiles || outputFiles.length === 0) {
                        loggerUi.warn(
                            `Handling preview processing for ${asset.name}: no files were picked as output files array is empty!`,
                        );
                        return [];
                    }

                    const smallestIndices = pickFilesIndicesByResolution(
                        outputFiles,
                        previewSettings.resolution,
                    );

                    if (!smallestIndices) {
                        loggerUi.warn(
                            `Handling preview processing for ${asset.name}: no files were picked as no file name contained resolution tag!`,
                        );
                        return [];
                    }

                    // Name the preview same as the original file, with a "(Preview quality N)" suffix. N is incremented for each existing preview of the same original.
                    const previewQualityIndex = asset.children.length + 1;

                    if (smallestIndices.length === 1) {
                        const originalNameWithoutExtension =
                            getFilenameWithoutExtension(
                                outputFiles[smallestIndices[0]].name,
                            ) ?? outputFiles[smallestIndices[0]].name;
                        const previewName = `${originalNameWithoutExtension} (Preview quality ${previewQualityIndex}).${serializer}`;

                        return [
                            {
                                assetIndex: smallestIndices[0],
                                relativePath: relativePath,
                                name: previewName,
                                hidden: true,
                                kind: "Preview",
                                notify: false,
                            },
                        ];
                    }

                    return smallestIndices.map((i) => {
                        const originalNameWithoutExtension =
                            getFilenameWithoutExtension(
                                outputFiles[smallestIndices[i]].name,
                            ) ?? outputFiles[smallestIndices[i]].name;
                        const previewName = `${originalNameWithoutExtension} (Preview quality ${previewQualityIndex}).${serializer}`;

                        return {
                            assetIndex: smallestIndices[i],
                            relativePath: relativePath,
                            name: previewName,
                            hidden: true,
                            kind: "Preview",
                            notify: false,
                        };
                    });
                },
            );
        },
        [getPerFormatProcessingSettings, startFileProcessing],
    );

    return { startPreviewFileProcessing };
}
