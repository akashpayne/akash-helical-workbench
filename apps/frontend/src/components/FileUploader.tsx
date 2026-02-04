import { useState } from 'react';
import clsx from 'clsx';
import { FiUpload } from 'react-icons/fi';

interface Props {
  onFileSelect: (file: File) => void;
}

export function FileUploader({ onFileSelect }: Props) {
  const [isDragActive, setIsDragActive] = useState(false);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(e.type === 'dragenter' || e.type === 'dragover');
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    const files = e.dataTransfer.files;
    if (files?.[0]) {
      onFileSelect(files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.currentTarget.files;
    if (files?.[0]) {
      onFileSelect(files[0]);
    }
  };

  return (
    <div
      onDragEnter={handleDrag}
      onDragLeave={handleDrag}
      onDragOver={handleDrag}
      onDrop={handleDrop}
      className={clsx('rounded-lg border-2 border-dashed p-8 text-center transition-colors', {
        'border-blue-400 bg-blue-50': isDragActive,
        'border-gray-300 bg-gray-50': !isDragActive,
      })}
    >
      <FiUpload className="mx-auto h-10 w-10 text-gray-400" />
      <p className="mt-2 text-sm font-medium text-gray-700">Drag and drop your file</p>
      <p className="mt-1 text-xs text-gray-600">or click to browse</p>
      <p className="mt-2 text-xs text-gray-500">
        Supported: .h5ad (single-cell), .fasta/.fa (DNA/RNA sequences)
      </p>

      <input
        type="file"
        onChange={handleChange}
        accept=".h5ad,.csv,.txt,.fasta,.fa,.fna"
        className="hidden"
        id="file-input"
      />
      <label htmlFor="file-input" className="mt-4 inline-block cursor-pointer">
        <span className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
          Select File
        </span>
      </label>
    </div>
  );
}
