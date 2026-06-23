# Week 4: Vision AI 심화 — 깊이의 벽과 데이터 부족 극복

> **이번 주 핵심 질문:** ResNet은 '깊이의 벽'을 어떻게 뚫었고, 우리는 작은 데이터로 어떻게 거대 모델을 활용하는가?
>
> 서사 흐름: Degradation Problem → Residual Block → 기울기 흐름 분석 → Transfer Learning(Feature Extraction vs Fine-tuning, LoRA) → Augmentation(Cutout/Mixup/CutMix, RandAugment).

## Opening (70초)

안녕하세요. 지난 3주차에서 CNN의 기본 구조와 Inductive Bias, 그리고 LeNet에서 AlexNet, VGG, GoogLeNet까지 이어지는 아키텍처 진화를 봤습니다. 특히 VGGNet은 '깊이가 답이다'를 증명했죠. 그런데 그 결론에는 함정이 있었습니다 — 56층 plain network가 20층 네트워크보다 학습 에러조차 더 높다는 모순적 현상.

세 파트로 진행합니다.
1. **깊이의 벽을 넘다 — ResNet**
2. **남이 학습한 모델 빌려쓰기 — Transfer Learning**
3. **데이터를 늘리기 — Augmentation**

세 토픽 모두 '데이터 부족이라는 현실의 벽을 어떻게 넘는가'라는 한 줄기로 묶입니다.

---

# 1. 깊이의 벽을 넘다 — ResNet

## 슬라이드 1-1: Degradation Problem — 56층이 20층보다 학습 에러가 높다

- VGG의 결론 '깊이가 답이다'를 그대로 밀어붙여 56층 plain net을 만들면 — 학습 에러가 20층보다 더 높음. 과적합과는 다른 새 문제
- **이론적 모순:** 56층의 추가된 36개 층이 모두 항등 함수가 되기만 해도 최소한 20층과 같은 성능이어야 함. 즉 '항등 함수조차 학습을 못 한다'
- He·Xavier 초기화와 Batch Normalization으로 30층까지는 풀렸지만, 곱셈 chain의 본질적 위험은 그대로 남음
- He 팀의 진단: 표현 능력은 충분하다, 그 능력에 도달하는 가중치를 SGD로 찾는 게 어렵다. 깊을수록 손실 표면이 험준해짐 — 미로 비유가 잘 맞음
- **왜 결정적인가:** 이 진단이 곧 해법의 방향을 정함. 정공법이 아니라 '구조를 바꿔서 항등 함수를 자명하게 만들자'로 발상이 전환됨

![image](/diagrams/week-4/resnet-1.png)

**스크립트:**

> 본격적인 시작은 충격적인 실험 결과입니다. He 팀이 'VGG보다 깊으면 더 좋겠지'라는 가설을 직접 테스트했더니, CIFAR-10에서 56층 plain net이 20층보다 학습 에러가 더 높게 나왔습니다. 핵심은 '학습 에러 자체'가 더 높다는 점입니다 — 과적합이라면 학습 에러는 낮아야 하니까요.
>
> 이론적 모순은 이렇습니다. 56층은 20층의 상위집합이라, 추가된 36개 층이 항등 함수만 되어도 최소한 같은 성능이어야 합니다. 그런데 안 됩니다. 즉 '항등 함수조차 학습 못 한다'가 진짜 메시지예요. He 팀은 이걸 Degradation Problem이라 명명했습니다.
>
> 진단은 '표현 능력은 충분, 가중치 탐색이 어렵다'였고, 이게 결정적이었습니다 — 정공법으로 옵티마이저를 개선하는 게 아니라 구조를 바꿔서 항등 함수를 자명하게 만들자는 발상의 전환을 가능하게 했죠.

## 슬라이드 1-2: Residual Block — H(x) = F(x) + x, 잔차만 학습한다

- **발상의 전환:** 출력 H(x) 전체를 학습하지 말고 잔차 F(x) = H(x) − x만 학습. 입력 x를 출력에 그대로 더해줌 (skip connection)
- **핵심 직관:** '아무것도 안 하는 게 최선'이라면 F(x)=0만 학습하면 됨. 가중치를 0 근처로 보내는 건 매우 쉬운 학습 — 항등 함수가 학습 시작점 근처에 있게 됨
- 비유: 시험에서 '답을 처음부터 새로 쓰기'보다 '답안에서 틀린 곳만 고치기'가 훨씬 쉽다
- 차원이 다르면? 1×1 Conv로 채널 맞추는 projection shortcut. 같으면 변환 없는 identity shortcut
- **Basic Block** (3×3, 3×3 두 단) vs **Bottleneck Block** (1×1축소-3×3-1×1복원). Bottleneck은 같은 계산 예산으로 더 깊게 쌓기 위한 장치

**수식:** $H(x) = F(x) + x$

![image](/diagrams/week-4/resnet-2.png)

**스크립트:**

> 발상의 전환을 수식으로 풀면, H(x) = F(x) + x. 네트워크가 출력 전체가 아니라 '입력에 더해줄 보정값', 즉 잔차 F(x)만 학습하면 됩니다. 결정적인 효과는 항등 함수의 난이도예요. F(x) = 0만 되면 출력이 그대로 x가 되는데, 가중치를 0 근처로 보내는 건 정규화·초기화가 자연스럽게 도와주는 매우 쉬운 일입니다. 항등 함수라는 해가 학습 시작점 옆에 있게 되는 거죠.
>
> 시험 비유 — '백지에 답을 처음부터 쓰기'보다 '답안에서 틀린 곳만 고치기'가 쉽습니다. 입력이 어느 정도 답에 가깝다고 보고 보정값만 학습하면 되니까요.
>
> Basic Block (ResNet-18/34)은 3×3 두 개. Bottleneck Block (ResNet-50/101/152)은 1×1로 256→64 축소, 3×3, 1×1로 64→256 복원. Bottleneck의 3×3은 64채널이라 256채널 그대로보다 약 16배 적은 가중치 — 같은 계산 예산으로 훨씬 깊게 쌓을 수 있습니다.

## 슬라이드 1-3: 왜 깊어도 학습되는가 — 곱셈 chain을 우회하는 +1

- 기울기 흐름은 본질적으로 곱셈 chain. 100층에서 각 층 미분이 평균 0.9면 0.9^100 ≈ 0.000027 → 사실상 0
- 100명이 한 줄로 메시지 전달, 각 사람이 90% 정확히 전달하면 마지막 사람은 0.003%만 받음 — 신호가 사라짐
- ResNet 블록은 $x_{l+1} = x_l + F(x_l)$. 반복 적용하면 출력이 입력의 '덧셈'으로 분해 — 곱셈이 아님
- **역전파 기울기에 '1 + ...' 형태 등장** → 곱셈 chain이 0이 되어도 1은 살아남음. 출력 기울기가 입력으로 직접 전달되는 직통 케이블카
- He 2016 후속 논문 'Identity Mappings'에서 정식 증명, pre-activation으로 1001층 ResNet을 CIFAR-10에서 학습 (에러 4.62%)

**수식:** $\frac{\partial L}{\partial x_l} = \frac{\partial L}{\partial x_L} \cdot \left(1 + \frac{\partial}{\partial x_l} \sum_i F(x_i, W_i)\right)$

![image](/diagrams/week-4/resnet-4.png)

**스크립트:**

> 항등 함수를 쉽게 학습한다는 것만으론 152층, 1000층 학습이 다 설명 안 됩니다. 두 번째 핵심은 기울기 흐름이에요. 곱셈 chain의 위험은 명확합니다 — 100층에서 평균 미분이 0.9여도 0.9^100 ≈ 0.0000027로 사실상 0이 됩니다.
>
> ResNet 블록은 $x_{l+1} = x_l + F(x_l)$이라, 반복 적용하면 신호가 곱셈이 아니라 덧셈으로 분해됩니다. 미분하면 기울기에 '1 + 기타 항' 형태가 등장하고, 핵심은 이 1입니다. 곱셈 chain이 0이 되어도 1은 사라지지 않아요. 출력 기울기가 입력으로 직접 전달되는 통로가 항상 살아 있는 겁니다.
>
> 산 비유 — 산길(F)과 직통 케이블카(skip) 두 갈래. 산길이 막혀도 케이블카는 작동합니다.
>
> ResNet-152 단일 모델 top-5 4.49%, 앙상블 3.57%로 ILSVRC 2015 우승. 사람 수준(5.1%)을 처음 추월. 그리고 이 한 줄 H(x) = F(x) + x가 Transformer, Stable Diffusion, AlphaFold 모든 곳에 들어 있습니다.

### CTO 질문 대비

**Q: 왜 Residual의 '+1' 항이 기울기 소실을 막는다고 단언할 수 있나요?**

ResNet에서 ∂L/∂x_l = ∂L/∂x_L × (1 + 잔차 항). 곱셈으로 시작하지 않고 덧셈으로 시작합니다. 잔차 항이 0이 되어도 1은 살아남아 출력 기울기가 그대로 입력에 전달되는 하한선이 보장됩니다. He 2016 논문은 이 1이 모든 깊이에 걸쳐 정확히 보존되려면 skip이 identity mapping이어야 함을 증명했고, 그래서 pre-activation 변형이 더 안정적입니다.

**Q: Bottleneck Block은 채널을 4배 줄였다 복원하는데, 표현력 손실 없이 효율만 가져오나요?**

엄밀히는 정보 손실이 발생할 수 있지만, 64차원이 충분히 풍부한 잠재 표현을 담고 1×1이 학습된 선형 변환이라 압축 방향을 데이터로부터 최적화합니다. 정량적으로 256채널 3×3 Conv 약 59만 개 vs Bottleneck 합쳐 약 7만 개로 8배 적어, 같은 예산에서 ResNet-152 (60M)까지 깊이 3배 늘릴 수 있습니다. 깊이가 가져오는 이득이 압축 손실을 압도해요.

**Q: Identity vs Projection shortcut 선택 기준?**

원칙: 차원 같으면 identity, 다르면 projection. He 2016 후속 논문이 1001층 매우 깊은 네트워크에선 identity가 결정적임을 증명. Projection의 1×1 Conv 가중치가 기울기에 미세 곱셈 항을 추가해서 깊이가 커질수록 누적 효과로 학습이 불안정해지기 때문입니다. 현대 ResNet 변형 거의 모두 'identity 우선'을 채택합니다.

---

# 2. 남이 학습한 모델 빌려쓰기 — Transfer Learning

## 슬라이드 2-1: 왜 ImageNet 가중치가 의료 영상에도 도움이 되는가

- **현실:** ImageNet은 1,400만 장. 우리 데이터는 의료 영상 100장, 공장 불량 50장. ResNet-50 (2,500만 파라미터)을 처음부터 학습하면 그냥 외움
- **핵심 통찰:** ImageNet으로 학습한 모델은 1,000개 분류기가 아니라 일반적 '시각적 특징 추출기'. 가장자리·텍스처·색은 자연 이미지면 어디서든 유효
- CNN 계층별 시각화 (Yosinski 2014): 1-2층은 Gabor 필터 유사 (도메인 무관), 중간 층은 텍스처·부분, 마지막 층은 ImageNet 1000 클래스 특화
- 의료 영상도 결국 명암 변화로 이루어진 자연 이미지. 가장자리·텍스처를 추출하는 능력은 폐 X-ray든 위성 사진이든 똑같이 유용
- **수치 사례:** chest X-ray 100장, ResNet-50 from scratch AUC 0.60 → ImageNet pretrained + Fine-tuning 0.93. 같은 100장으로 격차 0.33 — 초기 가중치 차이만으로

| 전략 | 학습 데이터 | 정확도 (AUC) |
|------|------------|-------------|
| ResNet-50 처음부터 학습 | 100장 | ~0.60 (사실상 무작위) |
| ImageNet pretrained + Feature Extraction | 100장 | ~0.85 |
| ImageNet pretrained + Fine-tuning | 100장 | ~0.93 |
| 도메인 특화 사전학습 + Fine-tuning | 100장 | ~0.95 |

![image](/diagrams/week-4/transfer-learning-1.png)

**스크립트:**

> ResNet-50의 2,500만 파라미터를 학습시키려면 1,400만 장 ImageNet이 필요한데, 실무 데이터는 의료 영상 100장, 공장 불량 50장 같은 식입니다. 처음부터 학습하면 그냥 외워버립니다.
>
> 자연스러운 의문 — '개·고양이 모델이 왜 폐렴 X-ray에 도움될까?' CNN 계층별 시각화 연구가 답을 줍니다. 1-2층은 Gabor 필터 형태로 수렴 — 자연 이미지의 통계적 보편성에서 자동으로 나오는 도메인 무관 특징입니다. 마지막 층만 ImageNet 1000 클래스 특화고요. 의료 영상도 명암 변화의 자연 이미지라 얕은 층 특징이 똑같이 유용합니다.
>
> 효과를 숫자로: chest X-ray 100장에서 from scratch AUC 0.60(무작위), ImageNet pretrained + Fine-tuning 0.93. '초기 가중치를 무엇으로 시작하느냐' 차이만으로 격차 0.33이 벌어집니다.

## 슬라이드 2-2: Feature Extraction vs Fine-tuning — 두 가지 전략

| 항목 | Feature Extraction | Fine-tuning |
|------|-------------------|-------------|
| 사전학습 층 | 모두 동결 | 일부 또는 전체 풀어둠 |
| 학습 대상 | 새 분류층만 | 새 분류층 + 뒷부분 일부 층 |
| 학습률 | 보통값 (10⁻³) | 매우 작게 (10⁻⁵ ~ 10⁻⁴) |
| 데이터 요구량 | 수십~수백 장 | 수백~수천 장 |
| 학습 시간 | 빠름 | 느림 |
| 도메인 차이 큼 | 부적합 | 더 풀어두면 적응 가능 |

**수식 (Feature Extraction):** $\hat{y} = g_\phi(f_\theta(x))$, $\theta$ 고정 / $\phi$만 학습

**4분면 결정 규칙:**
- 데이터 적음 + 유사 도메인 → **Feature Extraction**
- 데이터 적음 + 다른 도메인 → 어렵다 (데이터 추가 수집 고려)
- 데이터 많음 + 유사 도메인 → **Fine-tuning** (뒷부분 1-2 stage만)
- 데이터 많음 + 다른 도메인 → 더 많은 층 unfreeze 또는 도메인 특화 모델

**현재 트렌드 (2024-2026):**
- **Foundation Model:** CLIP zero-shot이 27개 데이터셋 중 16개에서 ResNet-50 supervised baseline 능가
- **PEFT/LoRA:** $W_\text{new} = W + BA$, $B \in \mathbb{R}^{d \times r}$, $A \in \mathbb{R}^{r \times d}$, $r \ll d$. d=4096, r=8이면 학습 파라미터 약 6.5만 (원래의 0.4%)
- **QLoRA:** 4bit 양자화 + LoRA → 7B 모델 fine-tuning을 RTX 4090(약 200만 원)에서 가능. 메모리 5-10배 절감

**스크립트:**

> 두 가지 표준 전략. Feature Extraction은 ResNet 마지막 분류층을 떼고 새 분류층 붙인 뒤, 앞쪽 모두 동결하고 새 분류층만 학습. 수식으로 g_φ(f_θ(x))에서 θ는 고정, φ만 학습. 학습률은 보통값 10⁻³, 데이터 수십~수백 장에 강력. 한계는 도메인 차이가 클 때.
>
> Fine-tuning은 한 발 더 — 뒷부분 깊은 층까지 함께 학습하되 매우 작은 학습률(10⁻⁵)로. 사전학습 가중치를 망치지 않게 하기 위해서입니다.
>
> 4분면 규칙: 데이터 양 × 도메인 유사도로 결정. 적음+유사면 Feature Extraction, 많음+유사면 Fine-tuning에서 1-2 stage만 풀기, 많음+다른 도메인이면 더 많이 풀거나 도메인 특화 모델.
>
> 2024-2026 트렌드 두 개. 첫째 Foundation Model — CLIP은 4억 (이미지, 텍스트) 쌍 contrastive learning으로 zero-shot transfer를 가능하게 했고, 27개 평가 데이터셋 중 16개에서 ImageNet 학습 ResNet-50을 이겼습니다. 둘째 PEFT — LoRA는 ΔW = BA, rank r=8이면 학습 파라미터 0.4%로 줄이면서 full fine-tuning의 90-95% 성능을 회복합니다. QLoRA는 4bit 양자화까지 더해서 RTX 4090에서 7B 모델 fine-tuning이 가능해졌어요.

### CTO 질문 대비

**Q: Foundation Model 시대에 ImageNet 사전학습은 여전히 유효한가요?**

여전히 유효하지만 위치가 바뀌었습니다. 'SOTA의 출발점'이 아니라 '안전하고 검증된 baseline'. 세 이유로 살아있어요 — (1) 모델 크기 작아 추론 빠름(엣지 배포 현실적), (2) catastrophic forgetting 없이 안정·디버깅 쉬움, (3) 작은 도메인 특화 데이터셋(수백~수천)에서는 Foundation Model 거대 표현이 과도해 ResNet이 비슷하거나 더 나음. 2026년 패턴은 'baseline ResNet → 부족하면 Foundation Model + LoRA'.

**Q: Fine-tuning에서 어느 층까지 unfreeze해야 하나요?**

기준 두 축: 데이터 양 × 도메인 유사도. 100~500장 → 분류층만, 500~2000장 → 마지막 stage 하나, 2000~10000장 → stage 3·4, 10000+ → stage 2부터. 도메인이 ImageNet과 다르면 한 단계 더 풀기. 학습률은 층별 차등(10⁻³, 10⁻⁴, 10⁻⁵) — discriminative learning rate. 검증: 검증 손실이 학습 손실보다 빨리 오르면 너무 풀린 것.

**Q: LoRA가 왜 동작하나요? 0.5%만 업데이트해도 효과적인 이유?**

가설은 'fine-tuning 시 ΔW가 본질적으로 저랭크'입니다. GPT-3 175B에서 ΔW의 effective rank가 r=1, 2 같은 매우 작은 값에서도 full fine-tuning 90% 회복. 직관적으로, 거대 모델 W는 사전학습으로 풍부한 특징 공간을 이미 갖고 있고 도메인 적응은 '어떤 방향을 강조할지' 정하는 일이라 변화량이 본질적으로 저차원. 백과사전 부록 한 챕터 추가하는 셈이에요.

---

# 3. 데이터를 늘리기 — Augmentation

## 슬라이드 3-1: 왜 증강인가 — 라벨 보존 변환으로 가짜 데이터 만들기

- 신경망 파라미터는 수백만~수십억, 라벨 이미지는 수천~수만. 모델 입장에서 가장 쉬운 학습은 픽셀 패턴 외우기 → 과적합
- 근본 해법: 데이터 늘리기. 그런데 라벨링은 비싸다 — 자율주행 한 장 수십 분, 의료 영상 1시간에 수십 장
- **핵심 통찰:** '고양이를 좌우 뒤집어도, 회전해도, 밝기 바꿔도 여전히 고양이'. 이미지에는 라벨을 바꾸지 않는 자연 변동성이 존재
- **기본 증강** (기하 + 색상): Horizontal Flip, Random Crop, Rotation ±10°, Color Jitter, Random Resized Crop. 매 epoch마다 무작위 적용 → 같은 이미지를 두 번 보지 않음
- **한계:** 단순 변환은 한 장 안에서 끝나는 저수준 변동성만. Occlusion, 큰 형태 변화, 객체 결합 같은 건 못 만듦 → 고급 증강 필요

![image](/diagrams/week-4/augmentation-1.png)

**스크립트:**

> 신경망 파라미터(수백만~수십억) vs 라벨 이미지(수천~수만). 모델 가장 쉬운 학습은 픽셀 패턴 외우기 — 과적합 발생. Dropout/BN은 '모델이 외우기 힘들게' 만드는 우회로일 뿐, 외울 대상이 적다는 본질은 그대로입니다. 라벨링은 비싸요(자율주행 한 장 수십 분, 의료 한 시간에 수십 장).
>
> 핵심 통찰 — '고양이 좌우 뒤집어도 고양이'. 라벨 보존 변환이라는 자연 변동성이 존재합니다. 매 epoch마다 무작위 변환하면 모델은 같은 이미지를 두 번 보지 않습니다. 데이터 N장, 변환 K가지면 효과적으로 N×K.
>
> 주의: 모든 변환이 안전하지 않음. 6→9, b→d 같은 라벨 변경 위험. 자연 이미지는 좌우 뒤집기 안전, 글자/숫자는 위험. 의료·위성은 90°, 180°도 안전한 경우 많음.
>
> 기본 증강 한계: 한 장 안에서 끝나서 occlusion, 큰 형태 변화, 객체 결합 못 만듦.

## 슬라이드 3-2: Cutout · Mixup · CutMix — 그리고 자동 증강

| 기법 | 픽셀 조작 | 라벨 처리 | 효과 |
|------|----------|----------|------|
| **Cutout** (2017) | 영역을 0/평균값으로 마스킹 | 그대로 | Occlusion 강건성. Dropout의 입력 공간 버전 |
| **Mixup** (2018) | 두 이미지를 λ 비율로 픽셀 혼합 | λ 비율로 라벨 혼합 | 부드러운 결정 경계 |
| **CutMix** (2019) | 영역을 다른 이미지 패치로 채움 | 면적 비율로 라벨 혼합 | Cutout + Mixup 장점 결합 |

**Mixup 수식:** $\tilde{x} = \lambda x_i + (1-\lambda) x_j$, $\tilde{y} = \lambda y_i + (1-\lambda) y_j$, $\lambda \sim \text{Beta}(\alpha, \alpha)$, $\alpha \in [0.1, 0.4]$

**CutMix 수식:** $\tilde{x} = M \odot x_A + (1-M) \odot x_B$, $\tilde{y} = \lambda y_A + (1-\lambda) y_B$

**자동 증강 비교:**

| 기법 | 탐색 비용 | 하이퍼파라미터 | 성능 |
|------|----------|---------------|------|
| AutoAugment (CVPR 2019) | ImageNet 약 5,000 GPU-시간 | 정책 자체 | 당시 SOTA |
| **RandAugment** (NeurIPS 2020) | **사실상 0** | (N, M) 두 개 | AutoAugment와 동등 또는 그 이상 |

**ViT 시대 표준 레시피:** RandAugment + Mixup + CutMix + Random Erasing 동시 적용.

![image](/diagrams/week-4/augmentation-2.png)

**스크립트:**

> Cutout(2017) — 무작위 사각형을 0으로 마스킹. 모델이 한두 특징(얼굴)에만 의존하지 않게. Dropout의 입력 공간 버전.
>
> Mixup(ICLR 2018) — 두 샘플의 픽셀과 라벨을 같은 λ 비율로 선형 결합. λ ~ Beta(α, α), α=0.2면 대부분 거의 원본, 가끔 강하게 섞임. 결정 경계가 부드러워지고 적대적 입력 강건.
>
> CutMix(ICCV 2019) — Cutout처럼 자르되 그 자리에 다른 이미지 패치를 붙이고, 라벨은 면적 비율로 혼합. Cutout occlusion 강건성 + Mixup 부드러운 라벨 + 픽셀 정보 보존 + 객체 위치 정보 유지.
>
> 자동 증강. AutoAugment(2019)는 RNN 컨트롤러 + 강화학습으로 정책 탐색 — ImageNet에 약 5,000 GPU-시간 소요. RandAugment(2020)는 탐색 자체를 제거 — 14개 후보 중 N개 균등 무작위, magnitude M 동일. (N, M) 두 하이퍼파라미터로 AutoAugment 동등 또는 그 이상 성능. 실무 표준이 됐습니다.
>
> ViT 시대 보너스: Inductive Bias가 약해 강한 증강 필수. DeiT/Swin 표준은 RandAugment + Mixup + CutMix + Random Erasing 동시 적용.

### CTO 질문 대비

**Q: Mixup의 베타 분포 α 선택 기준?**

α 작게(0.2) → 0/1 근처 극단값 자주, α=1 → 균등, α 크게(2.0) → 0.5 근처 자주. Mixup 원 논문 권장 α ∈ [0.1, 0.4] — 대부분 거의 원본, 가끔 강하게 섞임. 작은 데이터셋·작은 모델은 α=0.2, 큰 데이터셋·큰 모델은 α=0.8~1.0까지. detection은 박스 라벨 모호성으로 α≤0.5. CutMix는 면적 기반 라벨 혼합이라 α=1.0 안전.

**Q: RandAugment가 AutoAugment보다 단순한데도 비슷한 성능을 내는 이유?**

AutoAugment '최적 정책' 분석 결과 정책의 정보량이 사실 매우 작고, 진짜 중요한 건 magnitude 하나로 거의 결정됨을 발견. 강한 모델은 강한 증강, 약한 모델은 약한 증강 — magnitude 그리드 탐색만 하면 충분. AutoAugment는 결과적으로 '복잡한 방법으로 단순한 결론에 도달한' 셈. 도메인 특화 데이터셋(의료·위성)에선 AutoAugment 추가 이득 가능하지만, 일반 자연 이미지에선 RandAugment가 최선의 trade-off.

**Q: 분류와 detection·segmentation에서 증강 처리 차이?**

핵심: 라벨이 무엇이냐. 분류는 이미지만 변환해도 라벨 자동 보존. Detection은 박스 좌표(x_new = W − x_old, 회전 시 axis-aligned 박스 재생성), Segmentation은 마스크도 함께 변환 필요. Albumentations 라이브러리가 이미지·박스·마스크·키포인트 동시 처리해서 사실상 필수. mmdetection/detectron2 자체 파이프라인. Mixup·CutMix는 detection에서 박스 모호성 때문에 약하게(α 작게) 또는 분류 head에만 적용.

---

## Closing (95초)

오늘 4주차 정리. 큰 그림은 'Vision AI 심화' — 3주차 CNN 기반 위에 두 가지 현실의 벽을 넘는 도구를 얹었습니다.

1. **ResNet** — '깊이의 벽'. Degradation Problem(56층 > 20층 학습 에러)에서 출발해, 발상의 전환 H(x) = F(x) + x로 항등 함수를 시작점 옆에 놓고, '+1' 항이 곱셈 chain을 우회하는 직통 통로가 되어 152층, 1001층까지 학습. ImageNet에서 사람 수준 처음 추월.
2. **Transfer Learning** — '데이터 부족의 벽 ①'. ImageNet 사전학습 모델은 일반 시각 특징 추출기. Feature Extraction(앞 동결)과 Fine-tuning(뒷부분 풀기)의 두 전략. 거대 Foundation Model 시대에 LoRA가 학습 파라미터 0.5%만으로 90-95% 성능 회복.
3. **Augmentation** — '데이터 부족의 벽 ②'. 라벨 보존 변환의 기본 증강에서 출발해 Cutout·Mixup·CutMix 고급 기법, AutoAugment 강화학습이 RandAugment 두 하이퍼파라미터로 단순화.

세 토픽이 'ResNet으로 깊은 모델 만들고 → Transfer Learning으로 우리 데이터에 옮기고 → Augmentation으로 데이터 늘린다'는 한 줄기로 묶입니다 — 실전 Vision 파이프라인 거의 전부.

**핵심 키워드:** Residual Connection · Transfer Learning · Mixup/CutMix

### Next Week → Week 5: 텍스트와 시퀀스

다음 주는 도메인이 '텍스트'로 바뀝니다. RNN → LSTM → Attention 진화가 6주차 Transformer의 직접적 전신. 흥미로운 건 오늘 배운 Residual Connection이 Transformer 안에 그대로 들어 있다는 점 — LayerNorm(x + Sublayer(x)) 구조가 H(x) = F(x) + x와 정확히 같은 패턴. 도메인은 바뀌어도 깊은 네트워크의 학습 가능성을 보장하는 핵심 부품은 같습니다.

- **w5-text-embed** — 텍스트를 벡터로 (Word2Vec, GloVe, Subword)
- **w5-rnn** — 순환 신경망과 LSTM
- **w5-attention** — Attention 메커니즘 (Transformer 직계 전신)
