/**
 * Copyright (c) 2025-now VolSegStudio contributors, licensed under MIT, See LICENSE file for more info.
 *
 * @author Marek Eibel
 */

import { useCallback } from "react";
import { pushErrorNotification } from "../../../notifications/services/NotificationService";
import { loggerUi } from "../../../logger/services/UiLoggingService";
import { useManagedAssetsStore } from "../../../assets/stores/managedAssetsStore";
import { useProcessingStore } from "../../stores/processingStore";
import { useProcessVolumeSocket } from "../../api/volume/useProcessVolumeSocket";

type ProcessingJobSocketProps = {
    jobId: string;
};

export function ProcessingJobSocket(props: ProcessingJobSocketProps) {
    // Use the web socket hook for volume processing.
    useProcessVolumeSocket(
        props.jobId,
        // On progres.
        useCallback(
            (stage: string) => {
                // If the job does not exist, finish the handler and log the error.
                const job = useProcessingStore.getState().jobs.get(props.jobId);
                if (!job) {
                    pushErrorNotification(
                        `Internal error occurred when trying to handle processing web socket with invalid ID: ${props.jobId}!`,
                    );
                    loggerUi.error(
                        `Internal error occurred when trying to handle processing web socket with invalid ID: ${props.jobId}!`,
                    );
                    return;
                }

                // Update the job stage.
                useProcessingStore.getState().updateJobStage(props.jobId, stage);
            },
            [props.jobId],
        ),
        // On done.
        useCallback(
            async (result: string[]) => {
                // If the job does not exist, finish the handler and log the error.
                const job = useProcessingStore.getState().jobs.get(props.jobId);
                if (!job) {
                    pushErrorNotification(
                        `Internal error occurred when trying to handle processing web socket with invalid ID: ${props.jobId}!`,
                    );
                    loggerUi.error(
                        `Internal error occurred when trying to handle processing web socket with invalid ID: ${props.jobId}!`,
                    );
                    return;
                }

                // Mark job as completed.
                useProcessingStore.getState().completeJob(props.jobId, result);

                // Detach successfully finished job from the parent asset, if any, so it is not reported as still processing.
                useManagedAssetsStore
                    .getState()
                    .detachProcessingJob(job.asset.id, props.jobId);

                // Hand over the result to the job's own done handler.
                await job.onDone?.(result, job);
            },
            [props.jobId],
        ),
        // On error.
        useCallback(
            async (error: string) => {
                // If the job does not exist, finish the handler and log the error.
                const job = useProcessingStore.getState().jobs.get(props.jobId);
                if (!job) {
                    pushErrorNotification(
                        `Internal error occurred when trying to handle processing web socket with invalid ID: ${props.jobId}!`,
                    );
                    loggerUi.error(
                        `Internal error occurred when trying to handle processing web socket with invalid ID: ${props.jobId}!`,
                    );
                    return;
                }

                // Mark job as failed.
                useProcessingStore.getState().failJob(props.jobId, error);

                // Detach the failed job from the parent asset, if any, so it is not reported as still processing.
                useManagedAssetsStore
                    .getState()
                    .detachProcessingJob(job.asset.id, props.jobId);

                // Hand over the error to the job's own fail handler.
                await job.onFail?.(error, job);
            },
            [props.jobId],
        ),
    );

    // Component runs the hook, does not render anything.
    return null;
}
