import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { FileUploader } from '../components/FileUploader';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { useModels, useSubmitJob } from '../hooks/useJobs';

const formSchema = z.object({
  modelId: z.string().min(1, 'Model required'),
  batchSize: z.number().int().min(1).max(512).default(32),
});

type FormData = z.infer<typeof formSchema>;

export function JobLauncher() {
  const navigate = useNavigate();
  const { data: models, isLoading: modelsLoading } = useModels();
  const { mutate: submitJob, isPending: jobSubmitting } = useSubmitJob();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(formSchema),
  });

  const onSubmit = async (data: FormData) => {
    setSubmitError(null);
    setFileError(null);
    setUploadProgress(null);

    if (!selectedFile) {
      setFileError('Please select a file');
      return;
    }

    setUploadProgress('Uploading file...');

    submitJob(
      {
        modelId: data.modelId,
        file: selectedFile,
        batchSize: data.batchSize,
      },
      {
        onSuccess: (response) => {
          setUploadProgress(null);
          navigate(`/jobs/${response.id}`);
        },
        onError: (error) => {
          setUploadProgress(null);
          setSubmitError(error.message);
        },
      }
    );
  };

  if (modelsLoading) return <LoadingSpinner />;

  return (
    <div className="mx-auto max-w-2xl rounded-lg bg-white p-8 shadow">
      <h1 className="text-3xl font-bold text-gray-900">Launch Inference Job</h1>

      {submitError && (
        <div className="mt-4 rounded-md bg-red-50 border border-red-200 p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">Submission Error</h3>
              <p className="mt-1 text-sm text-red-700">{submitError}</p>
            </div>
          </div>
        </div>
      )}

      {uploadProgress && (
        <div className="mt-4 rounded-md bg-blue-50 border border-blue-200 p-4">
          <div className="flex items-center">
            <svg className="animate-spin h-5 w-5 text-blue-500 mr-3" viewBox="0 0 24 24">
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
                fill="none"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            <p className="text-sm font-medium text-blue-800">{uploadProgress}</p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700">Data File</label>
          <div className="mt-2">
            <FileUploader
              onFileSelect={(file) => {
                setSelectedFile(file);
                setFileError(null);
              }}
            />
            {selectedFile && <p className="mt-2 text-sm text-green-600">✓ {selectedFile.name}</p>}
            {fileError && <p className="mt-1 text-sm text-red-600">{fileError}</p>}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Model</label>
          <select
            {...register('modelId')}
            className="mt-2 block w-full rounded border border-gray-300 px-4 py-2 text-gray-900 focus:border-blue-500 focus:ring-blue-500"
          >
            <option value="">-- Select a model --</option>
            {models?.map((model) => (
              <option key={model.id} value={model.id}>
                {model.name} ({model.inputFormat})
              </option>
            ))}
          </select>
          {errors.modelId && <p className="mt-1 text-sm text-red-600">{errors.modelId.message}</p>}
          {models && models.length > 0 && (
            <div className="mt-3 rounded-md bg-gray-50 p-3">
              <p className="text-xs font-medium text-gray-600 mb-2">Model Categories:</p>
              <ul className="text-xs text-gray-500 space-y-1">
                <li>
                  <span className="font-medium">Single-cell (h5ad):</span> scGPT, Geneformer, UCE,
                  TranscriptFormer
                </li>
                <li>
                  <span className="font-medium">DNA sequences (fasta):</span> HyenaDNA, Caduceus
                </li>
                <li>
                  <span className="font-medium">RNA sequences (fasta):</span> Helix-mRNA,
                  Mamba2-mRNA
                </li>
                <li>
                  <span className="font-medium">DNA+RNA (fasta):</span> Evo 2
                </li>
              </ul>
            </div>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Batch Size</label>
          <input
            type="number"
            {...register('batchSize', { valueAsNumber: true })}
            defaultValue={32}
            min={1}
            max={512}
            className="mt-2 block w-full rounded border border-gray-300 px-4 py-2 text-gray-900 focus:border-blue-500 focus:ring-blue-500"
          />
          {errors.batchSize && (
            <p className="mt-1 text-sm text-red-600">{errors.batchSize.message}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={jobSubmitting || !selectedFile}
          className="w-full rounded bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {jobSubmitting ? 'Uploading & Submitting...' : 'Submit Job'}
        </button>
      </form>
    </div>
  );
}
