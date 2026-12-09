/**
 * Copyright (c) 2025-now VolSegStudio contributors, licensed under MIT, See LICENSE file for more info.
 *
 * @author Marek Eibel
 */

import { Divider, Paper, Select, Stack, Text } from "@mantine/core";
import { getAssetConfig } from "../../assets/domain/assetsDefinitions";
import { getResolutionLevelOptions } from "../../processing/resolution/domain/ResolutionLevel";
import { getSerializatorTypeOptions } from "../../processing/serializator/domain/SerializatorType";
import { useProcessingSettings } from "../hooks/useProcessingSettings";
import { DownsamplingStrategySelect } from "../../processing/downsampling/components/DownsamplingStrategySelect";

interface PerFormatProcessingSettingsPaperProps {
    /**
     * Extension without dot, e.g. `"map"`.
     */
    extension: string;
}

export function PerFormatProcessingSettingsPaper({
    extension,
}: PerFormatProcessingSettingsPaperProps) {
    // Use processing settings.
    const {
        getPerFormatProcessingSettings,
        setPerFormatRequireProcessingDownsamplingMethod,
        setPerFormatPreviewProcessingSettings,
        setPerFormatExportProcessingSettings,
    } = useProcessingSettings();

    const entry = getPerFormatProcessingSettings(extension);
    const definition = getAssetConfig(extension);
    if (!definition) {
        return null;
    }

    const requiresProcessing = definition.requiresProcessing;
    const resolutionOptions = getResolutionLevelOptions();
    const serializatorTypeOptions = getSerializatorTypeOptions();

    // Render the component.
    return (
        <Paper withBorder p="md">
            <Text fw={600} size="xl" mb="xs">
                .{extension}
            </Text>

            <Text size="sm" c="dimmed" mb="xs">
                {definition?.description ?? "Unknown format"}
            </Text>

            <Divider mb="md" />

            <Stack gap="md" style={{ maxWidth: 480 }}>
                {requiresProcessing && (
                    <>
                        <Text fw={500} size="xl">
                            Required processing
                        </Text>
                        <Select
                            label="Serializator type"
                            description="Fixed by the asset format definition."
                            data={serializatorTypeOptions}
                            value={entry.requireProcessing.serializatorType}
                            allowDeselect={false}
                            disabled
                        />
                        <DownsamplingStrategySelect
                            label="Volume downsampling method"
                            description="Applied when the file cannot be opened directly and must be processed."
                            value={entry.requireProcessing.volumeDownsamplingStrategy}
                            onChange={(value) =>
                                value &&
                                setPerFormatRequireProcessingDownsamplingMethod(
                                    extension,
                                    value,
                                    entry.requireProcessing
                                        .segmentationDownsamplingStrategy,
                                    entry.requireProcessing.resolution,
                                )
                            }
                        ></DownsamplingStrategySelect>
                        <DownsamplingStrategySelect
                            label="Segmentation downsampling method"
                            description="Applied when the file cannot be opened directly and must be processed."
                            value={entry.requireProcessing.volumeDownsamplingStrategy}
                            onChange={(value) =>
                                value &&
                                setPerFormatRequireProcessingDownsamplingMethod(
                                    extension,
                                    entry.requireProcessing.volumeDownsamplingStrategy,
                                    value,
                                    entry.requireProcessing.resolution,
                                )
                            }
                        ></DownsamplingStrategySelect>
                        <Select
                            label="Resolution"
                            description="Resolution of the asset after the required processing."
                            data={resolutionOptions}
                            value={entry.requireProcessing.resolution}
                            allowDeselect={false}
                            onChange={(value) =>
                                value &&
                                setPerFormatRequireProcessingDownsamplingMethod(
                                    extension,
                                    entry.requireProcessing.volumeDownsamplingStrategy,
                                    entry.requireProcessing
                                        .segmentationDownsamplingStrategy,
                                    value,
                                )
                            }
                        />
                        <Divider mt="sm" />
                    </>
                )}

                <Text fw={500} size="xl">
                    Preview processing
                </Text>

                <Select
                    label="Serializator type"
                    description="Fixed by the asset format definition."
                    data={serializatorTypeOptions}
                    value={entry.previewProcessing.serializatorType}
                    allowDeselect={false}
                    disabled
                />
                <DownsamplingStrategySelect
                    label="Volume downsampling method"
                    value={entry.previewProcessing.volumeDownsamplingStrategy}
                    onChange={(value) =>
                        value &&
                        setPerFormatPreviewProcessingSettings(
                            extension,
                            value,
                            entry.previewProcessing.segmentationDownsamplingStrategy,
                            entry.previewProcessing.resolution,
                        )
                    }
                ></DownsamplingStrategySelect>
                <DownsamplingStrategySelect
                    label="Segmentation downsampling method"
                    value={entry.previewProcessing.segmentationDownsamplingStrategy}
                    onChange={(value) =>
                        value &&
                        setPerFormatPreviewProcessingSettings(
                            extension,
                            entry.previewProcessing.volumeDownsamplingStrategy,
                            value,
                            entry.previewProcessing.resolution,
                        )
                    }
                ></DownsamplingStrategySelect>
                <Select
                    label="Resolution"
                    description="Resolution of the created preview."
                    data={resolutionOptions}
                    value={entry.previewProcessing.resolution}
                    allowDeselect={false}
                    onChange={(value) =>
                        value &&
                        setPerFormatPreviewProcessingSettings(
                            extension,
                            entry.previewProcessing.volumeDownsamplingStrategy,
                            entry.previewProcessing.segmentationDownsamplingStrategy,
                            value,
                        )
                    }
                />

                <Divider mt="sm" />

                <Text fw={500} size="xl">
                    Export & On-Load processing
                </Text>

                <Select
                    label="Serializator type"
                    description="Fixed by the asset format definition."
                    data={serializatorTypeOptions}
                    value={entry.exportProcessing.serializatorType}
                    allowDeselect={false}
                    disabled
                />
                <DownsamplingStrategySelect
                    label="Volume downsampling method"
                    description="Used when the export processes only files of this format. Or when working with Process-On-Load workflow (see Settings - Processing)."
                    value={entry.exportProcessing.volumeDownsamplingStrategy}
                    onChange={(value) =>
                        value &&
                        setPerFormatExportProcessingSettings(
                            extension,
                            value,
                            entry.exportProcessing.segmentationDownsamplingStrategy,
                            entry.exportProcessing.resolution,
                        )
                    }
                ></DownsamplingStrategySelect>
                <DownsamplingStrategySelect
                    label="Segmentation downsampling method"
                    description="Used when the export processes only files of this format. Or when working with Process-On-Load workflow (see Settings - Processing)."
                    value={entry.exportProcessing.segmentationDownsamplingStrategy}
                    onChange={(value) =>
                        value &&
                        setPerFormatExportProcessingSettings(
                            extension,
                            entry.exportProcessing.volumeDownsamplingStrategy,
                            value,
                            entry.exportProcessing.resolution,
                        )
                    }
                ></DownsamplingStrategySelect>
                <Select
                    label="Resolution"
                    description="Resolution of the processed volume embedded into the export."
                    data={resolutionOptions}
                    value={entry.exportProcessing.resolution}
                    allowDeselect={false}
                    onChange={(value) =>
                        value &&
                        setPerFormatExportProcessingSettings(
                            extension,
                            entry.exportProcessing.volumeDownsamplingStrategy,
                            entry.exportProcessing.segmentationDownsamplingStrategy,
                            value,
                        )
                    }
                />
            </Stack>
        </Paper>
    );
}
