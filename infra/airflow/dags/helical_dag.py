from datetime import datetime, timedelta
from airflow import DAG
from airflow.operators.python import PythonOperator
import requests
import json
import os

BACKEND_URL = os.getenv('BACKEND_URL', 'http://backend:3000')
DAG_ID = 'helical_inference'

default_args = {
    'owner': 'airflow',
    'retries': 2,
    'retry_delay': timedelta(minutes=1),
}

# Model registry mapping model IDs to Helical classes and configs
# Uses Helical's unified API: https://helical.readthedocs.io/
MODEL_REGISTRY = {
    # Single-Cell Models (h5ad input)
    'scgpt-v1': {
        'class': 'scGPT',
        'config_class': 'scGPTConfig',
        'input_type': 'anndata',
    },
    'geneformer-v1': {
        'class': 'Geneformer',
        'config_class': 'GeneformerConfig',
        'input_type': 'anndata',
    },
    'uce-v1': {
        'class': 'UCE',
        'config_class': 'UCEConfig',
        'input_type': 'anndata',
    },
    'transcriptformer-v1': {
        'class': 'TranscriptFormer',
        'config_class': 'TranscriptFormerConfig',
        'input_type': 'anndata',
    },
    # DNA Sequence Models (fasta input)
    'hyena-dna-v1': {
        'class': 'HyenaDNA',
        'config_class': 'HyenaDNAConfig',
        'input_type': 'dna_sequence',
    },
    'caduceus-v1': {
        'class': 'Caduceus',
        'config_class': 'CaduceusConfig',
        'input_type': 'dna_sequence',
    },
    # RNA Sequence Models (fasta input)
    'helix-mrna-v1': {
        'class': 'HelixmRNA',
        'config_class': 'HelixmRNAConfig',
        'input_type': 'rna_sequence',
    },
    'mamba2-mrna-v1': {
        'class': 'Mamba2mRNA',
        'config_class': 'Mamba2mRNAConfig',
        'input_type': 'rna_sequence',
    },
    # Multi-modality Model
    'evo2-v1': {
        'class': 'Evo2',
        'config_class': 'Evo2Config',
        'input_type': 'sequence',  # Handles both DNA and RNA
    },
}


def validate_input(**context):
    conf = context['dag_run'].conf or {}
    job_id = conf.get('jobId')
    model_id = conf.get('modelId')
    
    if not job_id:
        raise ValueError('jobId required')
    if not model_id:
        raise ValueError('modelId required')
    if model_id not in MODEL_REGISTRY:
        raise ValueError(f'Unknown model: {model_id}. Available: {list(MODEL_REGISTRY.keys())}')
    
    print(f'Validating job {job_id} with model {model_id}')
    return conf


def load_data(**context):
    conf = context['task_instance'].xcom_pull(task_ids='validate_input')
    data_path = conf.get('dataPath')
    model_id = conf.get('modelId')
    model_info = MODEL_REGISTRY[model_id]
    
    print(f"Loading data from {data_path} for {model_info['class']} (input_type: {model_info['input_type']})")
    
    # In production, this would load the actual data
    # For anndata: adata = sc.read_h5ad(data_path)
    # For sequences: sequences = read_fasta(data_path)
    
    return conf


def run_inference(**context):
    """
    Run inference using Helical's unified API.
    
    Helical provides a consistent interface across all models:
    1. Create config: config = ModelConfig()
    2. Initialize model: model = Model(config)
    3. Process data: dataset = model.process_data(data)
    4. Get embeddings: embeddings = model.get_embeddings(dataset)
    """
    conf = context['task_instance'].xcom_pull(task_ids='load_data')
    model_id = conf.get('modelId')
    batch_size = conf.get('batchSize', 32)
    data_path = conf.get('dataPath')
    
    model_info = MODEL_REGISTRY[model_id]
    model_class = model_info['class']
    config_class = model_info['config_class']
    input_type = model_info['input_type']
    
    print(f"Running inference:")
    print(f"  Model: {model_class}")
    print(f"  Config: {config_class}")
    print(f"  Input type: {input_type}")
    print(f"  Batch size: {batch_size}")
    print(f"  Data path: {data_path}")
    
    # Example of how Helical API would be called (commented out for mock):
    # 
    # from helical import {model_class}, {config_class}
    # 
    # config = {config_class}(batch_size=batch_size)
    # model = {model_class}(configurer=config)
    # 
    # if input_type == 'anndata':
    #     import scanpy as sc
    #     adata = sc.read_h5ad(data_path)
    #     dataset = model.process_data(adata)
    # else:
    #     sequences = read_fasta(data_path)
    #     dataset = model.process_data(sequences)
    # 
    # embeddings = model.get_embeddings(dataset)
    
    # Mock result for demonstration
    return {
        'jobId': conf['jobId'],
        'modelId': model_id,
        'modelClass': model_class,
        'inputType': input_type,
        'embeddings': 'mock_embeddings_path',
        'cells': 100,
        'embeddingDim': 512,
    }


def save_results(**context):
    result = context['task_instance'].xcom_pull(task_ids='run_inference')
    job_id = result['jobId']
    results_path = f'/data/results/{job_id}/embeddings.json'

    os.makedirs(f'/data/results/{job_id}', exist_ok=True)
    with open(results_path, 'w') as f:
        json.dump(result, f)

    try:
        requests.patch(
            f'{BACKEND_URL}/api/jobs/{job_id}/status',
            json={'status': 'SUCCESS', 'resultsPath': results_path},
            timeout=5
        )
    except Exception as e:
        print(f'Status update failed: {e}')

    return results_path

with DAG(
    DAG_ID,
    default_args=default_args,
    schedule_interval=None,
    start_date=datetime(2024, 1, 1),
    catchup=False,
) as dag:
    t1 = PythonOperator(task_id='validate_input', python_callable=validate_input)
    t2 = PythonOperator(task_id='load_data', python_callable=load_data)
    t3 = PythonOperator(task_id='run_inference', python_callable=run_inference)
    t4 = PythonOperator(task_id='save_results', python_callable=save_results)

    t1 >> t2 >> t3 >> t4
