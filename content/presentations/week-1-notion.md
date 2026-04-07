# Week 1 발표: ML 기초부터 모델 평가까지

> **AI Study Hub | 6주 AI/ML 커리큘럼 — 1주차 학습 내용 발표**

---

## 📌 발표 개요

| 항목 | 내용 |
|------|------|
| **주제** | AI/ML/DL 기초, 데이터 전처리, 회귀, 모델 평가 |
| **학습 목표** | ML의 큰 그림을 잡고, 데이터→모델→평가의 전체 파이프라인 이해 |
| **핵심 키워드** | 손실 함수, 경사하강법, 과적합, 교차 검증 |
| **발표 시간** | 약 25~30분 |

---

## Slide 1. AI ⊃ ML ⊃ DL: 큰 그림

### AI/ML/DL 포함 관계

![AI ⊃ ML ⊃ DL 동심원 다이어그램](/diagrams/week-1/ai-ml-dl-basics-4.png)

| 구분 | 핵심 | 사람의 역할 | 대표 기술 |
|------|------|-----------|----------|
| **AI** | 기계에 지능 부여 | 규칙 설계 | 전문가 시스템, 탐색 |
| **ML** | 데이터에서 패턴 학습 | 특징(feature) 설계 | Decision Tree, SVM |
| **DL** | 다층 신경망으로 학습 | 데이터와 구조만 설계 | CNN, Transformer |

### AI 역사 타임라인

![AI 역사 — 1956 다트머스 회의부터 2012 딥러닝 혁명까지](/diagrams/week-1/ai-ml-dl-basics-1.png)

### ML의 수학적 정의

> **θ\* = argmin_θ  L( f(X; θ), Y )**
>
> "예측 f(X;θ)와 정답 Y 사이의 손실 L을 최소화하는 파라미터 θ를 찾아라."

**핵심:** ML = 최적화 문제

---

## Slide 2. 학습 패러다임 4가지

| 패러다임 | 정답 데이터 | 학습 목표 | 대표 사례 |
|----------|-----------|----------|----------|
| **지도학습** | 필요 | 정답 맞추기 | 스팸 필터, 의료 진단 |
| **비지도학습** | 불필요 | 구조/패턴 발견 | 고객 군집화, 이상 탐지 |
| **강화학습** | 보상 신호 | 누적 보상 최대화 | AlphaGo, 로봇 보행 |
| **자기지도학습** | 자체 생성 | 데이터 표현 학습 | GPT, BERT |

### 지도학습 흐름도

![지도학습 흐름 — 입력+레이블 → 학습 → 모델 → 예측](/diagrams/week-1/supervised-learning-flow.png)

### 강화학습 루프

![강화학습 — Agent-Environment 상호작용 루프](/diagrams/week-1/reinforcement-learning-loop.png)

### 현대 AI의 핵심 통찰

> **ChatGPT = 자기지도학습(다음 토큰 예측) + 지도학습(SFT) + 강화학습(RLHF)**

![ChatGPT 학습 파이프라인 — 자기지도 → SFT → RLHF](/diagrams/week-1/chatgpt-training-pipeline.png)

### DL vs 전통 ML: 데이터 양에 따른 성능

![데이터 양이 증가할수록 DL이 전통 ML을 추월하는 성능 곡선](/diagrams/week-1/ai-ml-dl-basics-3.png)

- 데이터 적거나 정형 → **전통 ML** (해석 가능성 높음)
- 대규모 비정형(이미지/텍스트) → **DL** (특징 자동 추출)

---

## Slide 3. 전통 프로그래밍 vs 머신러닝

### 전통 프로그래밍

![전통적 프로그래밍 — 규칙 + 데이터 → 프로그램 → 결과](/diagrams/week-1/traditional-vs-ml-12.png)

> **Input + Rules → Output** (사람이 규칙 작성)

### 머신러닝

![머신러닝 — 데이터 + 정답 → 학습 알고리즘 → 모델](/diagrams/week-1/traditional-vs-ml-13.png)

> **Input + Output → Model(Rules)** (데이터에서 규칙 학습)

### ML이 필요한 3가지 조건

1. 규칙이 **너무 많아** 사람이 다 쓸 수 없을 때
2. 규칙 **자체를 정의할 수 없을 때** (이미지 인식, 음성 인식)
3. 규칙이 **계속 변할 때** (스팸 필터)

### ML이 부적합한 3가지 조건

1. 데이터가 적을 때 → 과적합 위험
2. 결정 이유 설명이 필요할 때 → 블랙박스 문제
3. 규칙이 이미 명확할 때 → 불필요한 복잡성

> **실무:** 자율주행 = 교통법규(규칙 기반) + 보행자 인식(ML) + 경로 탐색(알고리즘)

---

## Slide 4. 데이터 전처리 — "Garbage In, Garbage Out"

> ML 프로젝트 시간의 **60~80%**가 데이터 준비에 소요

### 전처리 파이프라인 전체 흐름

![데이터 전처리 파이프라인 — Raw Data → 결측치 → 스케일링 → 인코딩 → 분할](/diagrams/week-1/preprocessing-5.png)

### 4-1. 결측치 처리

| 상황 | 방법 | 비고 |
|------|------|------|
| 결측 < 5% | 행 삭제 | 정보 손실 적음 |
| 결측 5~30% | 평균/중앙값 대체 | 이상치 있으면 중앙값 |
| 관계 강함 | 모델 기반 대체 | KNN 등 |
| 열 결측 > 70% | 열 삭제 | 정보 거의 없음 |

### 4-2. 스케일링 3가지

![Min-Max vs Z-Score 비교 — 원본 데이터가 각각 [0,1] 범위와 평균0/σ1로 변환](/diagrams/week-1/normalization-comparison.png)

| 방법 | 수식 | 결과 |
|------|------|------|
| **Min-Max** | (x − x_min) / (x_max − x_min) | [0, 1] 범위 |
| **Z-Score** | (x − μ) / σ | 평균 0, 표준편차 1 |
| **Robust** | (x − median) / (Q₃ − Q₁) | 이상치에 강건 |

| 모델 유형 | 스케일링 필요? |
|----------|-------------|
| 경사하강법 기반 (신경망) | **필수** |
| 거리 기반 (KNN, SVM) | **필수** |
| 트리 기반 (XGBoost) | 불필요 |

### 4-3. 인코딩

![원-핫 인코딩 시각화](/diagrams/week-1/one-hot-encoding.png)

- **레이블 인코딩:** 순서 있는 범주 (학력, 만족도)
- **원-핫 인코딩:** 순서 없는 범주 (혈액형, 색상)

### 4-4. 데이터 누수 — 가장 치명적인 실수

![데이터 누수 방지 흐름도](/diagrams/week-1/preprocessing-6.png)

```
✅ 올바른 순서: 분할 → 학습에서 fit → 모든 데이터 transform
❌ 잘못된 순서: 전체 fit → 분할 (테스트 정보 누출!)
```

> **원칙:** `fit`은 학습 데이터에서만, `transform`은 모든 데이터에
> → `Pipeline`으로 자동 방지

---

## Slide 5. 선형 회귀 — ML의 Hello World

### 모델

![선형 회귀 — 산점도 위 최적 직선, x축 공부 시간, y축 시험 점수](/diagrams/week-1/regression-7.png)

> **ŷ = Wᵀ X + b**

### 손실 함수: MSE (Mean Squared Error)

> **MSE = (1/n) Σᵢ (ŷᵢ − yᵢ)²**

**왜 제곱하는가?**

1. 양수/음수 오차 상쇄 방지
2. 미분 가능 (경사하강법에 필요)
3. 큰 오차에 강한 페널티
4. 정규분포 가정 하 MLE와 동치

### 해를 구하는 두 가지 방법

| 방법 | 복잡도 | 적합한 상황 |
|------|-------|-----------|
| 정규방정식 `w* = (XᵀX)⁻¹Xᵀy` | O(n³) | 피처 수백 개 이하 |
| 경사하강법 | O(kn²) | 대규모, 비선형 모델 |

---

## Slide 6. 로지스틱 회귀 — 분류를 위한 확률 출력

### 왜 선형 회귀로 분류하면 안 되는가?

![선형 회귀로 분류 시도 — 출력이 0~1 범위를 벗어남](/diagrams/week-1/regression-8.png)

### 시그모이드 함수

![시그모이드 함수 — S자 곡선, z=0에서 출력 0.5](/diagrams/week-1/sigmoid-function.png)

> **σ(z) = 1 / (1 + e⁻ᶻ)**
>
> 어떤 값이든 **0~1 사이 확률**로 변환하는 함수

### 손실 함수: Binary Cross-Entropy

> **L = −(1/n) Σ [ yᵢ · log(ŷᵢ) + (1−yᵢ) · log(1−ŷᵢ) ]**

**MSE 대신 Cross-Entropy를 쓰는 이유:**

| 문제 | MSE + 시그모이드 | Cross-Entropy |
|------|----------------|---------------|
| 손실 함수 형태 | 비볼록 (지역 최솟값) | 볼록 |
| 기울기 소실 | 크게 틀려도 기울기 ≈ 0 | 틀릴수록 큰 기울기 |

### 핵심 연결: 뉴런 1개 = 로지스틱 회귀

> **z = wᵀx + b  →  a = σ(z)  →  L = CE(a, y)**

> **신경망은 이 뉴런을 여러 층으로 쌓은 것** → Week 2에서 다룸

---

## Slide 7. 두 모델 비교 & 신경망으로의 연결

### 선형 회귀 vs 로지스틱 회귀

![선형 vs 로지스틱 비교 다이어그램](/diagrams/week-1/linear-vs-logistic.png)

| 구분 | 선형 회귀 | 로지스틱 회귀 |
|------|----------|-------------|
| 문제 유형 | 회귀 (연속값) | 분류 (확률) |
| 출력 범위 | (−∞, +∞) | (0, 1) |
| 활성화 함수 | 없음 | 시그모이드 |
| 손실 함수 | MSE | Cross-Entropy |
| **기울기 형태** | **(ŷ−y)·x** | **(ŷ−y)·x** ← 동일! |

### MLE 통합 원리

- 선형 회귀: 오차 ~ 정규분포 → MLE = MSE 최소화
- 로지스틱 회귀: 출력 ~ 베르누이 → MLE = Cross-Entropy 최소화

> 둘 다 **"데이터를 가장 잘 설명하는 파라미터 찾기"**라는 하나의 원리

### XOR 문제 → 비선형의 필요성

![XOR 문제 — 직선 하나로 분리 불가 → 비선형 결정 경계 필요](/diagrams/week-1/regression-11.png)

선형 모델의 한계: 직선/평면 결정 경계만 학습 가능 → 뉴런을 여러 층으로 쌓아 극복 = **신경망**

---

## Slide 8. 경사하강법 & 옵티마이저

### 경사하강법 시각화

![경사하강법 — 3D 손실 곡면에서 공이 최저점으로 굴러가는 과정](/diagrams/week-1/gradient-descent.png)

### 핵심 업데이트 규칙

> **w ← w − α · (∂L/∂w)**
>
> "기울기(∂L/∂w)의 **반대 방향**으로, 학습률(α)만큼 이동"

### 배치 변형

| 변형 | 데이터 수 | 특징 |
|------|----------|------|
| Batch GD | 전체 N개 | 안정적이나 느림 |
| SGD | 1개 | 빠르나 불안정 |
| **Mini-batch** | 32~256 | GPU 최적, **표준** |

### 옵티마이저 진화

```
SGD → Momentum(관성 추가) → AdaGrad(파라미터별 학습률)
  → RMSProp → Adam(Momentum + RMSProp) → AdamW(+Weight Decay)
```

> **Adam:** `w ← w − α · m̂ₜ / (√v̂ₜ + ε)`
> - m̂ₜ = 기울기 이동 평균 (방향성)
> - v̂ₜ = 기울기 제곱 이동 평균 (스케일)

> **Adam이 현재 딥러닝의 사실상 기본 옵티마이저**
> (Transformer/LLM에서는 **AdamW** 표준)

---

## Slide 9. 정규화 — 과적합 방지

| 정규화 | 수식 | 효과 | 사용 시점 |
|--------|------|------|----------|
| **L2 (Ridge)** | L_data + λ Σ wᵢ² | 모든 가중치 균등 축소 | 모든 피처가 중요할 때 |
| **L1 (Lasso)** | L_data + λ Σ \|wᵢ\| | 불필요한 가중치 → 0 | 피처 선택이 필요할 때 |

> **큰 가중치 = 예민한 모델** → 정규화로 부드러운 패턴만 학습

---

## Slide 10. 데이터 분리: Train / Validation / Test

### 3-Way Split 비유

![Train/Val/Test — 교과서, 모의고사, 수능 비유](/diagrams/week-1/train-val-test-14.png)

| 역할 | 비유 | 목적 |
|------|------|------|
| **Training Set** | 📚 교과서 | 가중치 학습 |
| **Validation Set** | 📝 모의고사 | 하이퍼파라미터 튜닝 |
| **Test Set** | 🎓 수능 (1회만) | 최종 성능 평가 |

### 분할 비율

| 데이터 크기 | Train | Val | Test |
|------------|-------|-----|------|
| 소규모 (수천) | 60% | 20% | 20% |
| 중규모 (수만) | 80% | 10% | 10% |
| 대규모 (100만+) | 98% | 1% | 1% |

### 과적합 탐지: 학습 곡선

![학습 곡선 — Training Loss는 계속 하강, Validation Loss가 올라가면 과적합](/diagrams/week-1/train-val-test-15.png)

```
✅ 정상:   Training Loss ↓  &  Validation Loss ↓  (함께 하강)
⚠️ 과적합: Training Loss ↓  but Validation Loss ↑  (갈라짐!)
→ Early Stopping: 검증 손실이 올라가기 시작하면 학습 중단
```

---

## Slide 11. 교차 검증 (Cross-Validation)

### K-Fold CV

> 고정 분할 1회 → **운에 좌우됨**
> K-Fold → **안정적 성능 추정**

![K-Fold Cross-Validation — 데이터를 K등분, 돌려가며 검증](/diagrams/week-1/k-fold-cross-validation.png)

> **CV Score = (1/K) Σₖ Scoreₖ**

### 변형 비교

| 방법 | 핵심 | 사용 시점 |
|------|------|----------|
| **K-Fold** | 전체를 K등분, 돌려가며 검증 | 대부분의 상황 |
| **Stratified K-Fold** | 클래스 비율 보존 | **분류 기본값** |
| **LOO** | 1건 빼고 학습 | 데이터 ≤ 50건 |
| **Time Series Split** | 미래 누출 차단 | **시계열 필수** |

### Time Series Split

![Time Series Split — 학습 윈도우 확장, 미래 데이터 누출 차단](/diagrams/week-1/cross-validation-4.png)

### 의사결정 흐름

```
시계열?        → Time Series Split
분류?          → Stratified K-Fold (K=10)
데이터 ≤ 50건? → LOO
그 외          → K-Fold (K=5~10)
```

> **전처리는 각 폴드 안에서 독립적으로!** → `Pipeline` 사용 필수

---

## Slide 12. Week 1 핵심 연결 맵 & Week 2 예고

```
AI/ML/DL 개념 정리
    ↓ "왜 ML이 필요한가?"
전통 프로그래밍 vs ML
    ↓ "데이터를 모델에 넣으려면?"
데이터 전처리
    ↓ "가장 기본적인 모델은?"
회귀 (선형 → 로지스틱 → 경사하강법)
    ↓ "모델이 진짜 잘하는지?"
데이터 분리 (Train/Val/Test)
    ↓ "데이터가 부족하면?"
교차 검증 (K-Fold → Stratified → LOO)
    ↓
Week 2: 신경망으로!
```

### Week 2 예고

| 이번 주 | → | 다음 주 |
|---------|---|---------|
| 뉴런 1개 = 로지스틱 회귀 | → | 여러 층 = **신경망** |
| 경사하강법 | → | **역전파** (수백만 파라미터) |
| L1/L2 정규화 | → | **드롭아웃, 배치 정규화** |
| Cross-Entropy | → | 다양한 **손실 함수** |

---

## Q&A 예상 질문

1. **Q: ML과 DL의 핵심 차이?**
    - A: ML은 사람이 특성 설계, DL은 원시 데이터에서 특성 자동 학습 (표현 학습)

2. **Q: 로지스틱 회귀에서 MSE 대신 Cross-Entropy를 쓰는 이유?**
    - A: MSE + 시그모이드 → 비볼록 + 기울기 소실. Cross-Entropy는 틀릴수록 강한 학습 신호

3. **Q: 검증 세트와 테스트 세트의 차이?**
    - A: 검증은 HP 튜닝에 반복 사용, 테스트는 최종 평가에 1회만

4. **Q: 데이터 누수란?**
    - A: 테스트 셋 정보가 학습에 흘러드는 현상. fit은 학습에서만, Pipeline으로 방지

5. **Q: 정규방정식이 있는데 왜 경사하강법?**
    - A: 정규방정식은 O(n³)으로 대규모에 비효율적. 비선형 모델에는 경사하강법이 유일한 선택

---

*AI Study Hub — Week 1 발표 자료 | 2026.04*

---

## 📎 이미지 파일 목록 (Notion 업로드용)

Notion에 이미지를 삽입할 때, 아래 파일들을 `public/diagrams/week-1/` 폴더에서 업로드하세요:

| 슬라이드 | 파일명 | 내용 |
|---------|--------|------|
| 1 | `ai-ml-dl-basics-4.png` | AI/ML/DL 동심원 다이어그램 |
| 1 | `ai-ml-dl-basics-1.png` | AI 역사 타임라인 |
| 2 | `supervised-learning-flow.png` | 지도학습 흐름도 |
| 2 | `reinforcement-learning-loop.png` | 강화학습 루프 |
| 2 | `chatgpt-training-pipeline.png` | ChatGPT 학습 파이프라인 |
| 2 | `ai-ml-dl-basics-3.png` | 데이터 양 vs 성능 곡선 |
| 3 | `traditional-vs-ml-12.png` | 전통 프로그래밍 흐름도 |
| 3 | `traditional-vs-ml-13.png` | 머신러닝 흐름도 |
| 4 | `preprocessing-5.png` | 전처리 파이프라인 전체 흐름 |
| 4 | `normalization-comparison.png` | Min-Max vs Z-Score 비교 |
| 4 | `one-hot-encoding.png` | 원-핫 인코딩 시각화 |
| 4 | `preprocessing-6.png` | 데이터 누수 방지 흐름도 |
| 5 | `regression-7.png` | 선형 회귀 산점도 + 직선 |
| 6 | `regression-8.png` | 선형 회귀로 분류 시도 문제점 |
| 6 | `sigmoid-function.png` | 시그모이드 S자 곡선 |
| 7 | `linear-vs-logistic.png` | 선형 vs 로지스틱 비교 |
| 7 | `regression-11.png` | XOR 문제 / 뉴런 구조 |
| 8 | `gradient-descent.png` | 경사하강법 3D 시각화 |
| 10 | `train-val-test-14.png` | Train/Val/Test 비유 |
| 10 | `train-val-test-15.png` | 과적합 탐지 학습 곡선 |
| 11 | `k-fold-cross-validation.png` | K-Fold CV 구조도 |
| 11 | `cross-validation-4.png` | Time Series Split |
