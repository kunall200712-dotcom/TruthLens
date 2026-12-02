from pydantic import BaseModel, ConfigDict
from typing import Any, List, Optional

class DomainInfo(BaseModel):
    model_config = ConfigDict(extra='ignore')
    domain: str
    rating: str
    bias: str

class CitedSource(BaseModel):
    model_config = ConfigDict(extra='ignore')
    domain: str
    rating: str
    bias: str

class CorroborationResult(BaseModel):
    model_config = ConfigDict(extra='ignore')
    title: str
    url: str
    snippet: str

class ClaimCorroboration(BaseModel):
    model_config = ConfigDict(extra='ignore')
    claim: str
    results: List[CorroborationResult]

class ArticleMetadata(BaseModel):
    model_config = ConfigDict(extra='ignore')
    title: Optional[str] = None
    date: Optional[str] = None
    domain: Optional[str] = None

class MlSignal(BaseModel):
    model_config = ConfigDict(extra='ignore')
    term: str
    direction: str
    weight: float

class MlPrediction(BaseModel):
    model_config = ConfigDict(extra='ignore')
    label: str
    fake_probability: float
    real_probability: float
    confidence_score: int
    model_accuracy: float
    training_samples: int
    top_signals: List[MlSignal] = []

class AnalysisResult(BaseModel):
    model_config = ConfigDict(extra='ignore')
    analysis_id: str
    timestamp: str
    input_type: str
    source_url: Optional[str] = None
    processing_time_ms: int
    verdict: str
    credibility_score: int
    confidence: str
    summary: str
    red_flags: List[str]
    credible_signals: List[str]
    manipulation_tactics: List[str]
    key_claims: List[str]
    reasoning: str
    advice: str
    domain_info: Optional[DomainInfo] = None
    cited_sources: List[CitedSource] = []
    corroboration_results: List[ClaimCorroboration] = []
    article_metadata: Optional[ArticleMetadata] = None
    image_analysis: Optional[List[Any]] = []
    ml_prediction: Optional[MlPrediction] = None

class ErrorResponse(BaseModel):
    model_config = ConfigDict(extra='ignore')
    error: str
    detail: str
    analysis_id: str
