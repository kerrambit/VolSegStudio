/**
 * Copyright (c) 2025-now VolSegStudio contributors, licensed under MIT, See LICENSE file for more info.
 *
 * @author Marek Eibel
 */

/**
 * Id of the job.
 */
export type ProcessingJobId = string;

/**
 * Type of asset result after processing.
 */
export type ProcessingResultAssetType = "Volume" | "Segmentation";

/**
 * Status of job.
 */
export type ProcessingJobStatus = "Running" | "Success" | "Error";

/**
 * Description of a single asset chosen from the processing output to be added as a managed asset.
 */
export type ProcessedAssetChoice = {
    assetIndex: number;
    relativePath: string;
    name: string;
    hidden: boolean;
    kind: ManagedAssetChildKind;
    notify: boolean;
};

/**
 * Handler called when a processing job finishes successfully.
 * It receives paths of the processed files and the finished job itself.
 */
export type ProcessingJobDoneHandler = (
    resultPaths: string[],
    job: ProcessingJob,
) => void | Promise<void>;

/**
 * Handler called when a processing job fails.
 * It receives the error message and the failed job itself.
 */
export type ProcessingJobFailHandler = (
    errorMessage: string,
    job: ProcessingJob,
) => void | Promise<void>;

interface ProcessingJobBase {
    jobId: ProcessingJobId;
    file: FileData;
    assetType: ProcessingResultAssetType;
    stages: string[];
    /**
     * Id of the parent managed asset this job was started for. Undefined for standalone jobs.
     */
    parentAssetId?: AssetId;
    /**
     * This callback is called when the job finishes successfully.
     */
    onDone?: ProcessingJobDoneHandler;
    /**
     * This callback is called when the job fails.
     */
    onFail?: ProcessingJobFailHandler;
}

/**
 * Processing job, discriminated by its `status`.
 * The status is owned solely by the processing store and guarantees:
 * while `Running`, neither `resultPaths` nor `errorMessage` exists,
 * when `Success`, only `resultPaths` exists,
 * when `Error`, only `errorMessage` exists.
 */
export type ProcessingJob = ProcessingJobBase &
    (
        | { status: "Running" }
        | { status: "Success"; resultPaths: string[] }
        | { status: "Error"; errorMessage: string }
    );
