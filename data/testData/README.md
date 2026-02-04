# Test Data

This directory should contain `.h5ad` files (AnnData format) for testing

## Getting Sample Data from CellxGene

1. Visit [CellxGene Discover](https://cellxgene.cziscience.com/)
2. Browse the available datasets
3. Click on a dataset of interest
4. Click the Download button
5. Select `.h5ad` format
6. Save the file to this directory (`helical-workbench/data/testData/`)

### Recommended Datasets for Testing

For quick testing, choose smaller datasets (< 100MB) - not sure it'll handle anything larger

1. Quick Test Dataset:
   - Go to: https://cellxgene.cziscience.com/collections
   - Filter by "Cell Count" to find smaller datasets
   - Download any dataset with ~1,000-10,000 cells for faster testing

2. Example Direct Links (may change over time):
   - Browse collections at: https://cellxgene.cziscience.com/collections
   - Look for datasets marked with cell counts under 50,000 for reasonable file sizes

### File Naming

Name your files descriptively, for example:

- `pbmc_3k.h5ad` - Peripheral blood mononuclear cells, 3000 cells
- `brain_10k.h5ad` - Brain tissue, 10000 cells
- `test_small.h5ad` - A small test dataset

## Directory Structure

After downloading, your structure should look like:

```
data/
├── testData/
│   ├── README.md (this file)
│   ├── pbmc_3k.h5ad
│   └── ... (your downloaded files)
└── results/
    └── ... (job output will be stored here)
```

## Notes

- The `.h5ad` format is AnnData (Annotated Data), the standard format for single-cell genomics data
- Files are mounted into Docker containers at `/data/testData/`
- The Airflow DAG will read from and write results to `/data/results/`
- Large files (>1GB) may cause slower job execution
