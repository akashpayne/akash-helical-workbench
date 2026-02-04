FROM apache/airflow:2.10.5-python3.11

USER root
RUN apt-get update && apt-get install -y \
    curl \
    git \
    build-essential \
    gfortran \
    pkg-config \
    libhdf5-dev \
    && rm -rf /var/lib/apt/lists/*

USER airflow

    # Install Helical and dependencies for biological foundation models
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir \
    numpy \
    pandas \
    scipy \
    anndata \
    scanpy \
    requests \
    biopython

# Install helical separately (it has many dependencies)
RUN pip install --no-cache-dir helical

COPY dags /opt/airflow/dags
