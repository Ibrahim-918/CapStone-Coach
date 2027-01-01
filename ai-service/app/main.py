from fastapi import FastAPI

app = FastAPI(
    title="Capstone Coach AI Service",
    description="AI-powered academic assistance and defence preparation",
    version="1.0.0"
)


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "service": "Capstone Coach AI"
    }