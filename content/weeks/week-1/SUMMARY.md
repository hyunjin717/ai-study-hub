# Week 1 집약 요약 — ML 기초부터 모델 평가까지

> 6개 토픽의 핵심 개념, 수식, 연결 관계를 하나의 문서로 압축한 레퍼런스.

---

## 1. AI ⊃ ML ⊃ DL: 큰 그림

$$
\text{DL} \subset \text{ML} \subset \text{AI}
$$

| 구분 | 핵심 | 사람의 역할 | 대표 기술 |
|------|------|------------|----------|
| **AI** | 기계에 지능 부여 | 규칙 설계 | 전문가 시스템, 탐색 |
| **ML** | 데이터에서 패턴 학습 | 특징(feature) 설계 | Decision Tree, SVM, RF |
| **DL** | 다층 신경망으로 학습 | 데이터와 구조만 설계 | CNN, RNN, Transformer |

**ML의 수학적 정의** — 최적화 문제:

$$
\theta^* = \arg\min_{\theta} \; L(f(X;\theta),\, Y)
$$

"예측 $f(X;\theta)$와 정답 $Y$ 사이의 손실 $L$을 최소화하는 파라미터 $\theta$를 찾아라."

### 학습 패러다임 4가지

| 패러다임 | 정답 데이터 | 학습 목표 | 대표 사례 |
|----------|-----------|----------|----------|
| **지도학습** | 필요 (비용 높음) | 정답 맞추기 | 스팸 필터, 의료 진단 |
| **비지도학습** | 불필요 | 구조/패턴 발견 | 고객 군집화, 이상 탐지 |
| **강화학습** | 불필요 (보상 신호) | 누적 보상 최대화 | AlphaGo, 로봇 보행 |
| **자기지도학습** | 불필요 (자체 생성) | 데이터 표현 학습 | GPT, BERT |

핵심 통찰: **현대 AI는 패러다임을 결합한다.** ChatGPT = 자기지도학습(다음 토큰 예측) + 지도학습(SFT) + 강화학습(RLHF).

**DL vs 전통 ML 선택 기준:**
- 데이터 적거나 정형 → 전통 ML (해석 가능성 높음)
- 대규모 비정형(이미지/텍스트) → DL (특징 자동 추출)

---

## 2. 전통 프로그래밍 vs 머신러닝

$$
\text{전통: } \text{Input} + \text{Rules} \rightarrow \text{Output}
$$

$$
\text{ML: } \text{Input} + \text{Output} \rightarrow \text{Model(Rules)}
$$

**ML이 필요한 3가지 조건:**
1. 규칙이 너무 많아 사람이 다 쓸 수 없을 때
2. 규칙 자체를 명확히 정의할 수 없을 때 (이미지 인식, 음성 인식)
3. 규칙이 계속 변할 때 (스팸 필터)

**ML이 부적합한 3가지 조건:**
1. 데이터가 적을 때 → 과적합 위험
2. 결정 이유 설명이 필요할 때 → 설명 가능성 문제
3. 규칙이 이미 명확할 때 → 불필요한 복잡성

**특성(Feature)과 특성 공학:**

$$
\hat{y} = w_1 x_1 + w_2 x_2 + \cdots + w_n x_n + b
$$

특성 공학 = 모델이 더 잘 학습할 수 있도록 특성을 가공/생성하는 작업. 정형 데이터에서 여전히 모델 성능의 핵심.

**ML 과제 3유형:**
- **분류** → $\hat{y} \in \{0, 1, \ldots, K\}$ (범주)
- **회귀** → $\hat{y} \in \mathbb{R}$ (연속 수치)
- **군집화** → 정답 없이 비슷한 것끼리 묶기 (비지도)

---

## 3. 데이터 전처리

> "Garbage In, Garbage Out" — 데이터 품질이 모델 성능의 상한선.

### 3-1. 결측치 처리

| 상황 | 방법 | 핵심 |
|------|------|------|
| 결측 < 5% | 행 삭제 | 단순, 정보 손실 적음 |
| 결측 5~30% | 평균/중앙값/최빈값 대체 | 이상치 있으면 중앙값 권장 |
| 결측 높고 변수 간 관계 강함 | 모델 기반 대체 (KNN 등) | 정확도 높지만 복잡 |
| 열 결측 > 70% | 열 삭제 | 정보가 거의 없음 |

### 3-2. 스케일링

$$
\text{Min-Max: } x_{\text{scaled}} = \frac{x - x_{\min}}{x_{\max} - x_{\min}} \quad \rightarrow [0, 1]
$$

$$
\text{Z-Score: } x_{\text{scaled}} = \frac{x - \mu}{\sigma} \quad \rightarrow \text{평균 0, 표준편차 1}
$$

$$
\text{Robust: } x_{\text{scaled}} = \frac{x - \text{median}}{Q_3 - Q_1} \quad \rightarrow \text{이상치에 강건}
$$

| 모델 유형 | 스케일링 필요? | 이유 |
|----------|-------------|------|
| 경사하강법 기반 (선형 회귀, 신경망) | **필수** | 기울기 불균형 → 학습 비효율 |
| 거리 기반 (KNN, SVM, K-Means) | **필수** | 큰 스케일 피처가 거리 지배 |
| 트리 기반 (RF, XGBoost) | 불필요 | 대소 비교만 사용 |

### 3-3. 인코딩

- **레이블 인코딩:** 순서 있는 범주 (학력, 만족도)에만 사용
- **원-핫 인코딩:** 순서 없는 범주 (혈액형, 색상). 범주 많으면 차원 폭발 주의

### 3-4. 데이터 누수 (Data Leakage) — 가장 치명적인 실수

**원칙: fit은 학습 데이터에서만, transform은 모든 데이터에.**

```
올바른 순서: 분할 → 학습 셋에서 fit → 학습/테스트 모두 transform
잘못된 순서: 전체 데이터 fit → 분할 (테스트 정보가 학습에 누출)
```

`sklearn.pipeline.Pipeline`으로 전처리~모델을 묶으면 누수 자동 방지.

---

## 4. 회귀 — 선형 회귀 & 로지스틱 회귀

> 이 두 모델 안에 딥러닝의 핵심 개념(손실 함수, 경사하강법, 가중치/편향)이 모두 들어 있다.
> **신경망의 뉴런 하나 = 로지스틱 회귀와 구조적으로 동일.**

### 4-1. 선형 회귀 (연속값 예측)

$$
\hat{y} = \mathbf{W}^\top \mathbf{X} + b
$$

**손실 함수: MSE (Mean Squared Error)**

$$
\text{MSE} = \frac{1}{n} \sum_{i=1}^{n} (\hat{y}_i - y_i)^2
$$

제곱을 쓰는 이유:
1. 양수/음수 오차의 상쇄 방지
2. 미분 가능 (경사하강법에 필요)
3. 큰 오차에 강한 페널티
4. 정규분포 가정 하의 MLE와 동치

**정규방정식 vs 경사하강법:**

$$
\text{정규방정식: } \mathbf{w}^* = (\mathbf{X}^\top \mathbf{X})^{-1} \mathbf{X}^\top \mathbf{y} \quad O(n^3)
$$

피처 수백 개 이하 → 정규방정식. 수만 개 이상 → 경사하강법이 유일한 선택.

### 4-2. 로지스틱 회귀 (이진 분류)

선형 출력을 **시그모이드**로 0~1 확률로 변환:

$$
\sigma(z) = \frac{1}{1 + e^{-z}}, \quad z = \mathbf{w}^\top \mathbf{x} + b
$$

시그모이드가 선택된 이유: 로짓(logit) $\log\frac{p}{1-p}$의 범위가 $(-\infty, +\infty)$로 선형 출력과 일치. 시그모이드는 로짓의 역함수 — 수학적으로 자연스러운 다리.

**손실 함수: Binary Cross-Entropy**

$$
\mathcal{L} = -\frac{1}{n} \sum_{i=1}^{n} \left[ y_i \log(\hat{y}_i) + (1-y_i) \log(1-\hat{y}_i) \right]
$$

MSE 대신 Cross-Entropy를 쓰는 이유:
1. MSE + 시그모이드 → 비볼록(non-convex) → 지역 최솟값에 갇힘
2. MSE + 시그모이드 → 기울기 소실(vanishing gradient) → "크게 틀려도 학습 안 됨"
3. Cross-Entropy 기울기: $\frac{\partial \mathcal{L}}{\partial w} = \frac{1}{n}\sum(\hat{y}_i - y_i) \cdot x_i$ — 틀릴수록 큰 기울기

**정보이론적 직관:**
- 정보량: $I(x) = -\log(p(x))$ — 확률 낮을수록 높은 놀라움
- 엔트로피: $H(p) = -\sum p(x)\log(p(x))$ — 평균 놀라움 = 불확실성
- Cross-Entropy: $H(p,q) = -\sum p(x)\log(q(x))$ — 예측 $q$가 실제 $p$를 얼마나 잘 설명하나

**MLE 통합 원리:**
- 선형 회귀: 오차 ~ 정규분포 가정 → MLE = MSE 최소화
- 로지스틱 회귀: 출력 ~ 베르누이 분포 → MLE = Cross-Entropy 최소화
- 다른 손실 함수로 보이지만 **"데이터를 가장 잘 설명하는 파라미터 찾기"라는 하나의 원리.**

### 4-3. 두 모델 비교

| 구분 | 선형 회귀 | 로지스틱 회귀 |
|------|----------|-------------|
| 문제 유형 | 회귀 (연속값) | 분류 (확률 → 임계값) |
| 출력 범위 | $(-\infty, +\infty)$ | $(0, 1)$ |
| 활성화 함수 | 없음 | 시그모이드 |
| 손실 함수 | MSE | Cross-Entropy |
| 기울기 형태 | $(\hat{y}-y) \cdot x$ | $(\hat{y}-y) \cdot x$ **(동일!)** |

기울기가 동일한 이유: 둘 다 지수족(exponential family)에 속하는 GLM(일반화 선형 모델).

### 4-4. 경사하강법 (Gradient Descent)

$$
w \leftarrow w - \alpha \cdot \frac{\partial \mathcal{L}}{\partial w}
$$

- $\alpha$ (학습률): 너무 크면 발산, 너무 작으면 느린 수렴 + 지역 최솟값 갇힘

**배치 변형:**

| 변형 | 데이터 수 | 특징 |
|------|----------|------|
| Batch GD | 전체 N개 | 안정적이나 느림, 메모리 부담 |
| SGD | 1개 | 빠르나 불안정 |
| **Mini-batch GD** | 32~256 | GPU 병렬화 최적, 안정성+속도 균형, **표준** |

**옵티마이저 진화:**

| 옵티마이저 | 핵심 아이디어 |
|-----------|-------------|
| SGD | 기울기 방향 이동 (기본) |
| Momentum | 과거 기울기 누적 → 진동 감소, 가속 |
| AdaGrad | 파라미터별 학습률 자동 조정 |
| RMSProp | AdaGrad 학습률 소멸 문제 해결 |
| **Adam** | Momentum + RMSProp. **사실상 기본값** |
| AdamW | Adam + Weight Decay. Transformer/LLM 표준 |

$$
\text{Adam: } w \leftarrow w - \alpha \cdot \frac{\hat{m}_t}{\sqrt{\hat{v}_t} + \epsilon}
$$

$m_t$: 기울기 이동 평균(방향성), $v_t$: 기울기 제곱 이동 평균(스케일).

### 4-5. 정규화 (Regularization) — 과적합 방지

$$
\mathcal{L}_{\text{Ridge}} = \mathcal{L}_{\text{data}} + \lambda \sum w_i^2 \quad \text{(L2: 가중치 균등 축소)}
$$

$$
\mathcal{L}_{\text{Lasso}} = \mathcal{L}_{\text{data}} + \lambda \sum |w_i| \quad \text{(L1: 불필요한 가중치 → 0, 자동 피처 선택)}
$$

큰 가중치 = 입력의 작은 변화에 민감한 "예민한" 모델 → 정규화로 억제.

### 4-6. 다중 클래스 → Softmax

$$
\text{softmax}(z_i) = \frac{e^{z_i}}{\sum_{j=1}^{K} e^{z_j}}
$$

모든 출력의 합 = 1 (확률 분포). 신경망 마지막 층의 분류에서 동일하게 사용.

### 4-7. 선형 모델의 한계 → 신경망으로

선형 모델은 직선/평면 결정 경계만 학습 가능 (XOR 문제 풀 수 없음).

**뉴런 하나의 계산:**
$$
z = \mathbf{w}^\top\mathbf{x} + b \quad \rightarrow \quad a = \sigma(z) \quad \rightarrow \quad \mathcal{L} = \text{CE}(a, y)
$$

이것이 로지스틱 회귀와 **완전히 동일**. 뉴런을 여러 층으로 쌓으면 → 신경망 → 보편 근사 정리.

---

## 5. 데이터 분리 (Train / Validation / Test)

> "학습 데이터로 평가하면 과적합을 감지할 수 없다."

| 역할 | 비유 | 목적 |
|------|------|------|
| **Training Set** | 교과서 | 가중치 학습 |
| **Validation Set** | 모의고사 | 하이퍼파라미터 튜닝, 과적합 감시 |
| **Test Set** | 수능 (1회만) | 최종 성능 평가 |

**분할 비율:**

| 데이터 크기 | Train | Val | Test |
|------------|-------|-----|------|
| 소규모 (수천) | 60% | 20% | 20% |
| 중규모 (수만) | 80% | 10% | 10% |
| 대규모 (100만+) | 98% | 1% | 1% |

### 과적합 탐지 — 학습 곡선

$$
L_{\text{train}} \downarrow \text{ and } L_{\text{val}} \downarrow \quad \Rightarrow \text{ 정상 학습}
$$

$$
L_{\text{train}} \downarrow \text{ but } L_{\text{val}} \uparrow \quad \Rightarrow \text{ 과적합 시작 → Early Stopping}
$$

### 층화 분할 (Stratified Splitting)

불균형 데이터(예: 양성 2%)에서 **각 분할의 클래스 비율을 원본과 동일하게** 유지. 분류 문제에서는 항상 Stratified 분할 권장.

---

## 6. 교차 검증 (Cross-Validation)

> 고정 분할 1회 → 운에 좌우됨. 교차 검증 → 안정적 성능 추정.

### K-Fold CV

$$
\text{CV Score} = \frac{1}{K}\sum_{k=1}^{K} \text{Score}_k, \quad \text{Var} = \frac{1}{K}\sum_{k=1}^{K}(\text{Score}_k - \text{CV Score})^2
$$

모든 데이터가 정확히 한 번씩 검증에 사용. K=5 또는 K=10이 표준.

### 변형 비교

| 방법 | 핵심 | 편향 | 분산 | 사용 시점 |
|------|------|------|------|----------|
| **K-Fold** (K=5/10) | 전체를 K묶음, 돌려가며 검증 | 중~낮 | 낮~중 | 대부분의 상황 |
| **Stratified K-Fold** | K-Fold + 클래스 비율 보존 | 낮 | 낮 | **분류 문제 기본값** |
| **LOO** (K=N) | 1건 빼고 학습, N번 반복 | 최소 | 높 | 데이터 수십 건 이하 |
| **Nested CV** | 바깥(성능 추정) + 안쪽(HP 튜닝) | 공정 | 중 | 논문, 공정 비교 필요 시 |
| **Time Series Split** | 학습 윈도우 확장, 미래 누출 차단 | - | - | **시계열 필수** |

### 의사결정 흐름

```
시계열? → Time Series Split
분류?   → Stratified K-Fold (K=10)
데이터 ≤ 50건? → LOO
HP 튜닝 필요? → Nested CV
그 외 → K-Fold (K=5~10)
```

### 교차 검증 + 전처리 주의

각 폴드 안에서 독립적으로 전처리해야 누수 방지. `Pipeline`으로 전처리~모델 묶기 필수:

```python
pipe = Pipeline([('scaler', StandardScaler()), ('model', model)])
scores = cross_val_score(pipe, X, y, cv=StratifiedKFold(10), scoring='f1')
```

---

## Week 1 핵심 연결 맵

```
AI/ML/DL 개념 정리
    ↓ "왜 ML이 필요한가?"
전통 프로그래밍 vs ML
    ↓ "데이터를 모델에 넣으려면?"
데이터 전처리 (결측치 → 스케일링 → 인코딩)
    ↓ "가장 기본적인 모델은?"
회귀 (선형 → 로지스틱 → 손실 함수 → 경사하강법 → 정규화)
    ↓ "모델이 진짜 잘하는지 어떻게 아나?"
데이터 분리 (Train/Val/Test → 과적합 탐지)
    ↓ "데이터가 부족하면?"
교차 검증 (K-Fold → Stratified → LOO → Nested → Time Series)
    ↓
Week 2: 신경망 (뉴런 = 로지스틱 회귀 → 층 쌓기 → 역전파)
```

**Week 2로의 다리:**
- 뉴런 하나 = 로지스틱 회귀 → 여러 층 = 신경망 → 비선형 문제 해결
- 경사하강법 → 역전파(수백만 파라미터의 기울기를 효율적으로 계산)
- 정규화(L1/L2) → 드롭아웃, 배치 정규화로 확장
- Cross-Entropy → 다양한 손실 함수로 확장
