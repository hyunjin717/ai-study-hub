# 커리큘럼 (시즌 1)

> 💡 **발표 가이드**: 필수 위주로 진행 후 시간 여유에 따라 선택 항목 추가
> 

---

## 1주차 (4/9) — AI / ML / DL 기초

- **[필수]** AI · ML · DL 개념 차이 및 머신러닝 분류 (지도 · 비지도 · 강화학습)
- **[필수]** 전통적 프로그래밍 vs 머신러닝 — 규칙 기반과 데이터 기반의 차이
- **[필수]** 선형 회귀 · 로지스틱 회귀 — 고전 ML 알고리즘 훑기
- **[필수]** 데이터 전처리 기초 (정규화 · 인코딩 · 결측치 처리)
- **[필수]** 학습/검증/테스트 셋 분리
- **[선택]** 교차 검증 (Cross-Validation)

---

## 2주차 (4/16) — 신경망 구조 & 학습 원리

비선형성을 어떻게 가지는가

- **[필수]** 신경망 구조 — 레이어 · 노드 · 가중치 · 편향
- **[필수]** 순전파 · 역전파 · 경사하강법 기초
- **[필수]** 활성화 함수 (Sigmoid · ReLU 위주) · 손실 함수 (MSE · Cross-Entropy)
- **[필수]** 과적합 개념 · Dropout · Batch Normalization
- **[선택]** 표현 공간 · 차원의 저주 · Manifold 가설
- **[선택]** 정규화 기법 상세 (L1/L2) 및 다양한 옵티마이저(Momentum 등) 비교

---

## 3주차 (4/23) — Vision AI 기초

- **[필수]** 이미지 데이터의 특성 — 픽셀 · 채널 · 공간적 구조
- **[필수]** CNN 구조 — Convolution · Pooling · Stride · Padding
- **[선택]** Inductive Bias — CNN이 이미지에 강한 이유
- **[선택]** 주요 아키텍처 흐름 (LeNet → AlexNet → VGGNet → GoogLeNet)

---

## 4주차 (4/30) — Vision AI 심화

- **[필수]** Residual Connection 아이디어 · ResNet 구조
- **[필수]** Transfer Learning 개념 · Feature Extraction vs Fine-tuning
- **[필수]** 데이터 증강(Data Augmentation) · 소량 데이터 대응 전략
- **[선택]** Object Detection 패러다임 (R-CNN, YOLO)
- **[선택]** Semantic/Instance Segmentation 개념

---

## 5주차 (5/7) — NLP 기초 & Attention

- **[필수]** 텍스트 전처리 · 단어 임베딩 개념
- **[필수]** RNN · LSTM · GRU 구조와 한계 (Vanishing Gradient · Bottleneck 문제)
- **[필수]** Seq2Seq 구조 · Attention Mechanism 등장 배경
- **[선택]** 임베딩 방법론 상세 (Word2Vec · GloVe · FastText)

---

## 6주차 (5/14) — Transformer 원리

- **[필수]** Transformer 전체 구조 — Self-Attention · Multi-Head Attention · Positional Encoding
- **[필수]** Feed-Forward Layer · Residual Connection · Layer Normalization
- **[필수]** Encoder-only (BERT 계열) · Decoder-only (GPT 계열) · Encoder-Decoder 비교
- **[선택]** $\sqrt{d_k}$ 스케일링
- **[선택]** Transformer의 확장 가능성 — Scaling Law · Emergent Ability 개요
- **[선택]** 토크나이저 방법론 (BPE · WordPiece · SentencePiece)