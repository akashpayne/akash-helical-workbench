import { createPrismaClient } from '../src/lib/prisma';

const prisma = createPrismaClient();

async function main() {
  const models = [
    // Single-Cell Models (h5ad input)
    {
      id: 'scgpt-v1',
      name: 'scGPT',
      description: 'Single-cell GPT for gene expression embeddings',
      inputFormat: 'h5ad',
      gpuMemoryGb: 16,
    },
    {
      id: 'geneformer-v1',
      name: 'Geneformer',
      description: 'Transformer model for single-cell gene expression',
      inputFormat: 'h5ad',
      gpuMemoryGb: 24,
    },
    {
      id: 'uce-v1',
      name: 'UCE',
      description: 'Universal Cell Embedding for cross-dataset integration',
      inputFormat: 'h5ad',
      gpuMemoryGb: 16,
    },
    {
      id: 'transcriptformer-v1',
      name: 'TranscriptFormer',
      description: 'Transformer model for transcript-level analysis',
      inputFormat: 'h5ad',
      gpuMemoryGb: 24,
    },
    // DNA Sequence Models (fasta input)
    {
      id: 'hyena-dna-v1',
      name: 'HyenaDNA',
      description: 'Long-range DNA sequence model',
      inputFormat: 'fasta',
      gpuMemoryGb: 16,
    },
    {
      id: 'caduceus-v1',
      name: 'Caduceus',
      description: 'Bidirectional DNA sequence model',
      inputFormat: 'fasta',
      gpuMemoryGb: 16,
    },
    // RNA Sequence Models (fasta input)
    {
      id: 'helix-mrna-v1',
      name: 'Helix-mRNA',
      description: 'mRNA foundation model for therapy design',
      inputFormat: 'fasta',
      gpuMemoryGb: 24,
    },
    {
      id: 'mamba2-mrna-v1',
      name: 'Mamba2-mRNA',
      description: 'Mamba-based mRNA sequence model',
      inputFormat: 'fasta',
      gpuMemoryGb: 16,
    },
    // Multi-modality Model (fasta input - handles both DNA and RNA)
    {
      id: 'evo2-v1',
      name: 'Evo 2',
      description: 'DNA and RNA foundation model',
      inputFormat: 'fasta',
      gpuMemoryGb: 32,
    },
  ];

  console.log('Seeding foundation models...');

  for (const model of models) {
    const created = await prisma.foundationModel.upsert({
      where: { id: model.id },
      update: {},
      create: model,
    });
    console.log(`✓ ${created.name}`);
  }

  console.log('Seeding complete!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
