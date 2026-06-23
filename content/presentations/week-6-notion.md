# Week 6: Transformer 원리 — Attention Is All You Need

> **이번 주 핵심 질문:** RNN을 통째로 빼고 attention만 남기면 어떤 일이 일어나는가, 그리고 그 한 발상이 어떻게 BERT·GPT·ChatGPT·Claude로 이어졌는가?
>
> 서사 흐름: 토크나이저(모델이 보는 입자) → Self-Attention(RNN의 진짜 병목을 풀다) → √dk 스케일링(작은 디테일이 학습을 살린다) → FFN·Residual·LayerNorm(블록의 나머지) → BERT vs GPT(같은 뿌리, 두 갈래) → Scaling Law(왜 LLM은 폭발했나).

## Opening (75초)

안녕하세요. 6주차, 마지막 수업입니다. 지난주 5주차에서 우리는 RNN의 한계를 어떻게 깰지 추적했습니다 — Word2Vec의 단어 임베딩, LSTM의 장기 의존성, 그리고 Bahdanau의 attention까지. 거기서 attention은 디코더가 인코더의 어디를 볼지 결정하는 보조 메커니즘이었습니다. 그런데 2017년 6월, Google Brain의 Vaswani 팀이 한 줄짜리 도발을 던졌습니다 — 'Attention Is All You Need.' RNN을 통째로 빼고 attention만 남기자는 발상이었죠. 8년이 지난 오늘, 우리가 매일 쓰는 ChatGPT, Claude, Gemini는 전부 이 한 논문의 직계 후손입니다.

다섯 파트로 진행합니다.
1. **토크나이저 — 모델이 보는 입자**
2. **Transformer 구조 — RNN을 빼다** (Self-Attention + √dk)
3. **블록의 나머지 — FFN, Residual, LayerNorm**
4. **BERT vs GPT — 같은 뿌리, 두 갈래**
5. **Scaling Law — 왜 LLM은 폭발했나**

오늘 25분 동안 이 다섯 파트를 따라가면, LLM 시대의 입구가 머릿속에 자리잡을 겁니다.

---

# 1. 토크나이저 — 모델이 보는 입자

## 슬라이드 1-1: 단어 → 글자 → 서브워드

- 단어 단위: 어휘 폭발(한국어 수십만) + OOV — 신조어·오타가 모두 `<UNK>`로 떨어진다
- 글자 단위: 어휘는 100 미만이지만 시퀀스가 4-6배 길어져 attention O(n²) 비용이 16-36배
- 서브워드: 자주 쓰는 단어는 통째로, 드문 단어만 의미 있는 조각으로 — 어휘 30k~200k 사이
- 토크나이저는 한 번 정하면 못 바꾼다 — 어휘 변경 = 임베딩 행렬 처음부터 재학습

**스피커 노트:**

> 본격적인 Transformer 얘기로 들어가기 전에, 모델이 입력으로 받는 ‘토큰’이 무엇인지 먼저 짚고 가야 합니다. 왜냐하면 토크나이저는 모델 설계에서 가장 먼저 결정되고, 한 번 정하면 거의 못 바꾸는 결정이거든요. 어휘를 바꾸려면 임베딩 행렬을 처음부터 다시 학습해야 하니까요. 가장 단순한 발상은 공백으로 잘라 단어를 토큰으로 쓰는 겁니다. 그런데 한국어는 ‘먹다, 먹었다, 먹겠습니다’가 모두 별개 토큰이 되어 어휘가 수십만으로 폭발하고, 신조어 ‘챗지피팅’은 `<UNK>` 토큰 하나로 뭉뚱그려집니다.
>
> 그러면 반대로 글자 단위로 쪼개면? 어휘는 100 미만이지만, ‘tokenization’이 12개 글자 토큰이 되면서 시퀀스가 4-6배 길어집니다. Self-Attention은 시퀀스 길이의 제곱에 비례하니까 비용이 16-36배가 됩니다. 그래서 절충안이 서브워드입니다 — 자주 쓰는 단어는 통째로 두고, 드문 단어만 의미 있는 조각으로 쪼개는 거죠. 어휘 크기는 보통 3만에서 20만 사이에서 정합니다.

## 슬라이드 1-2: BPE · WordPiece · SentencePiece — 그리고 한국어

**세 알고리즘의 핵심 차이**
- BPE (GPT): 가장 자주 나오는 쌍을 반복 머지 → byte-level로 OOV가 수학적으로 불가능
- WordPiece (BERT): freq(AB)/(freq(A)·freq(B)) 점수 — 우도가 가장 크게 증가하는 쌍을 합침
- SentencePiece (Llama·Gemma): 공백을 ▁로 치환해 사전 분리 없음 — 다국어 표준
- 같은 'tokenization' → GPT는 ['token','ization'], BERT는 ['token','##ization']

**한국어 토큰 효율 — 비용에 직결**
- 한국어는 영어 대비 평균 2.36배 토큰이 필요하다 (API 비용 2배)
- GPT-2 BPE 50k: 약 18-22 토큰 → GPT-4o o200k 200k: 약 6-8 토큰
- 어휘 진화: 30k(BERT) → 50k(GPT-2) → 128k(Llama 3) → 200k(GPT-4o)
- ‘strawberry의 r 개수’ 문제 — 모델은 토큰 단위로 학습한다, 글자 아님

**스피커 노트:**

> 서브워드를 자동으로 학습하는 세 가지 알고리즘이 있습니다. 첫째 BPE는 ‘가장 자주 나오는 쌍을 반복적으로 합치자’는 단순한 발상입니다. GPT 계열이 쓰는 byte-level BPE는 글자 대신 UTF-8 바이트(256개)에서 시작하기 때문에 OOV가 수학적으로 불가능합니다. 둘째 WordPiece는 BERT가 쓰는데, 빈도가 아니라 ‘우도 증가량’으로 머지 기준을 바꿉니다 — A와 B가 각자 흔할수록 합칠 때 정보 손실이 크다는 직관입니다. 셋째 SentencePiece는 공백 자체를 일반 토큰 ▁로 다뤄서 사전 분리가 필요 없습니다. 그래서 일본어·한국어 같은 언어에 잘 맞고, Llama·Gemma 등 거의 모든 다국어 LLM의 표준이 됐습니다.
>
> 실무적으로 가장 중요한 건 한국어 토큰 효율입니다. 한국어는 영어보다 평균 2.36배 토큰을 더 씁니다 — API 비용이 그대로 2배라는 뜻입니다. 그래서 어휘 크기가 진화해왔습니다 — BERT 30k에서 GPT-4o의 200k까지. 그리고 작년에 화제가 된 ‘strawberry의 r은 몇 개?’ 문제 — GPT-4가 자주 2개라고 답하는 이유가 바로 이겁니다. ‘strawberry’가 ['st','raw','berry'] 3개 토큰으로 쪼개지는데, 모델은 글자가 아니라 토큰을 학습 단위로 본 거예요. 토크나이저의 한계가 그대로 모델의 한계가 됩니다.

### Q&A

**Q: 왜 byte-level BPE가 다국어에 강한가요? 그냥 글자 단위 BPE랑 뭐가 다른가요?**

글자 단위 BPE는 학습 데이터에 등장한 유니코드 글자만 어휘에 들어갑니다. 그래서 학습 코퍼스에 안 나온 한자나 이모지가 추론 시 등장하면 다시 OOV가 됩니다. Byte-level BPE는 글자 대신 UTF-8 바이트 256개에서 시작해 어떤 문자도 1-4바이트 시퀀스로 표현됩니다. ‘안’이라는 한글은 UTF-8로 3바이트인데, byte-level에서는 항상 그 3바이트 시퀀스로 표현 가능해서 학습에 없던 문자도 깨질 일이 없어요. 단점도 있습니다 — 한국어가 영어보다 토큰을 2.36배 더 쓰는 이유 중 하나가 byte-level이라는 점입니다. 그래서 cl100k_base와 o200k_base에서는 한국어 빈도 높은 글자 조합을 별도 토큰으로 등록해 효율을 끌어올렸습니다.

**Q: 토크나이저 없는 모델 — ByT5나 Meta BLT 같은 게 BPE를 대체할 가능성이 있나요?**

충분히 있습니다. BPE의 본질적 한계가 ‘strawberry r 세기’ 문제에서 드러났듯, 고정 어휘는 글자·바이트 수준 추론이 약합니다. ByT5는 시퀀스가 4-6배 길어 처리량 75%이지만, Meta의 Byte Latent Transformer(2024)는 entropy 기반 dynamic patching으로 비용을 절반으로 줄여 Llama 3 8B 수준 성능을 보였습니다. 다만 BPE는 인프라(tiktoken, HuggingFace 표준)가 깊게 박혀 있어 단기간에 갈아엎기 어렵습니다. 2026년 현재 BPE는 압도적 표준이고, CJK 같은 고비용 언어는 어휘 확장으로 대응하는 게 실용적입니다.

> *토큰 단위가 정해졌으니, 이제 그 토큰들이 어떻게 Transformer 블록을 통과하는지 볼 차례입니다. 5주차 attention의 직계 후손, Self-Attention으로 들어가봅시다.*

---

# 2. Transformer 구조 — RNN을 빼다

## 슬라이드 2-1: RNN의 진짜 병목 — 시간축 직렬 처리

- RNN은 h_t = f(h_{t-1}, x_t) — 100단어면 100단계를 순서대로 밟아야 한다
- GPU 코어 5,120개가 있어도 한 번에 한 단계 → 슈퍼마켓에 계산대가 많아도 손님이 한 줄로 서면 무용지물
- 발상의 전환: '이전 hidden state 의존' → '모든 위치 간 직접 연결' = Self-Attention
- 5주차 Q·K·V를 같은 시퀀스에서 모두 뽑으면, 100단어든 1000단어든 한 행렬 곱으로 끝

**스피커 노트:**

> Transformer를 이해하려면 먼저 RNN이 왜 죽었는지부터 짚어야 합니다. 5주차에서 우리는 Bahdanau attention이 번역 품질을 크게 올린 걸 봤습니다. 그런데 한 가지에서는 여전히 답답했어요 — 학습 속도. Sutskever 팀의 Seq2Seq는 8 GPU로 10일이 걸렸습니다. 당시 GPU의 진짜 강점은 코어 수천 개가 행렬 곱을 동시에 처리하는 병렬성이었는데, RNN은 이걸 못 살렸어요. 왜냐하면 RNN의 정의 자체가 h_t를 계산하려면 h_{t-1}이 먼저 필요하다는 거니까요. 100단어 문장이면 100단계를 순서대로 밟아야 합니다.
>
> 2014-2016년 GRU, QRNN, SRU 같은 시도들이 한 셀의 계산은 빠르게 했지만 ‘시간축 직렬 처리’라는 본질적 제약은 그대로였습니다. 그래서 Vaswani 팀이 던진 발상의 전환이 이겁니다 — ‘이전 위치의 hidden state에 의존’하지 말고, ‘모든 위치 간 직접 연결’로 가자. 그러면 100단어든 1000단어든 한 행렬 곱으로 끝납니다.

## 슬라이드 2-2: Self-Attention — Q, K, V를 한 시퀀스에서

- Q = XW^Q, K = XW^K, V = XW^V — 같은 입력에 세 가지 역할의 표현
- 정보 흐름 경로: RNN O(n) (멀수록 흐려짐) → Self-Attention O(1) (모두 직접 연결)
- 직렬 단계: RNN O(n) → Self-Attention O(1) — GPU 친화적
- 비용은 O(n²) — 짧은 시퀀스에서 빠르고, 긴 시퀀스에서 메모리 폭발 (Flash Attention이 해결)

**수식:** $$\text{SelfAttention}(X) = \text{softmax}\!\left(\frac{(X W^Q)(X W^K)^\top}{\sqrt{d_k}}\right) (X W^V)$$

![image](/diagrams/week-6/transformer-1.png)

**스피커 노트:**

> 이게 Self-Attention입니다. 입력 X 하나에서 세 개의 학습 가능한 행렬 W_Q, W_K, W_V를 통과시켜 Q, K, V를 만듭니다. 같은 단어가 누가 보느냐에 따라 다르게 보이는 셈이에요 — Query는 ‘내가 찾는 게 뭐야’, Key는 ‘나는 뭘 광고할까’, Value는 ‘내가 실제 담고 있는 정보’. 그 다음은 5주차 attention과 똑같습니다 — Q와 K의 내적으로 점수를 계산하고, √dk로 나누고, softmax 후 V와 가중합. 차이는 단 하나, Q·K·V가 모두 같은 시퀀스에서 나온다는 점입니다.
>
> 이게 왜 RNN보다 강력한가? 세 가지입니다. 첫째 거리 무관 직접 연결 — 'The animal didn't cross because it was tired'에서 'it'과 'animal'이 50단어 떨어져 있어도 한 번의 점수 계산으로 연결됩니다. 둘째 완전한 병렬화 — 모든 점수가 한 번의 행렬 곱이라 GPU의 모든 코어가 동시에 일합니다. 셋째 동적 가중치 — 어느 단어가 어느 단어를 볼지가 입력에 따라 매번 달라집니다. 비용도 있습니다. 시간/메모리 복잡도가 O(n²)이에요. 5주차에서 살짝 언급한 Flash Attention이 이 O(n²) 메모리를 IO-aware tiling으로 푸는 현대 답이죠.

## 슬라이드 2-3: Multi-Head + Positional Encoding

- Multi-Head: 한 set의 Q·K·V는 한 종류 관계만 잡는다 → h개 head로 분업 (문법/참조/거리/순서)
- 트릭: 각 head 차원을 1/h로 줄여 총 비용은 single-head와 거의 동일
- Self-Attention은 permutation-equivariant — 단어 순서 바꿔도 결과 같음 (큰 문제)
- Sinusoidal PE: 차원별 다른 주파수의 sin/cos — 시계의 초침/분침/시침 비유
- 현재 표준: RoPE — Q와 K에 회전 행렬을 곱해 상대 거리만 남김 (Llama·Mistral·Gemma)

![image](/diagrams/week-6/transformer-2.png)

**스피커 노트:**

> Self-Attention 하나로는 한계가 있습니다. 단어 간 관계는 여러 종류거든요 — 문법, 참조, 의미. 한 set의 W_Q, W_K, W_V는 그중 한 종류에 집중하기 쉽습니다. 그래서 Vaswani 팀은 영리한 트릭을 썼어요 — Self-Attention을 h개 head로 병렬로 돌리되, 각 head의 차원은 1/h로 줄입니다. d_model이 512이고 head가 8개면 head당 차원이 64. 총 비용은 single-head 512차원과 거의 같지만, 8개 head가 ‘분업’합니다. 실제로 학습된 BERT의 attention map을 head별로 시각화하면 — 한 head는 직전 토큰에, 한 head는 동사-주어 의존 관계에 자연스럽게 주목합니다. 회의에 변호사·회계사·엔지니어를 동시에 부르는 것과 같아요.
>
> 그런데 Self-Attention에는 묘한 약점이 하나 있습니다 — 단어 순서를 바꿔도 결과가 똑같아요. permutation-equivariance. 자연어에서 ‘개가 사람을 물었다’와 ‘사람이 개를 물었다’를 구분 못 하면 큰일이죠. 그래서 위치 정보를 임베딩에 더해줍니다 — Vaswani의 Sinusoidal PE는 차원별 다른 주파수의 sin/cos를 씁니다. 시계의 초침/분침/시침 비유예요. 2021년 이후로는 RoPE가 사실상 표준이 됐어요 — Q와 K에 위치별 회전 행렬을 곱해서 점수가 상대 거리에만 의존하게 만듭니다. Llama 3가 학습은 8K로 했는데 추론을 128K까지 늘릴 수 있는 비결이 RoPE입니다.

### Q&A

**Q: Self-Attention이 O(n²)인데 100만 토큰 컨텍스트는 어떻게 가능한가요?**

naive Self-Attention은 n×n 점수 행렬을 메모리에 들고 있어야 해서 100만 토큰이면 1조 entry가 필요합니다. 이걸 푸는 두 갈래 접근이 있어요. 첫째 Flash Attention(Dao 2022)은 점수 행렬을 한 번에 만들지 않고 블록 단위로 잘라 SRAM에서 계산한 뒤 즉시 버립니다. 메모리는 O(n)으로 줄지만 결과는 수학적으로 동일합니다. 둘째 sparse attention — Mistral의 Sliding Window는 가까운 4096개만 봐서 O(n·w)로 줄이고, DeepSeek의 MLA는 GQA보다 더 압축된 KV 표현을 씁니다. Gemini 1.5와 Claude 3의 100만 토큰 컨텍스트가 이 조합으로 가능해진 거예요.

**Q: Decoder의 Masked Self-Attention과 Cross-Attention — 두 개가 왜 다 필요한가요?**

‘I love you’를 ‘나는 너를 사랑한다’로 번역할 때, '사랑한다'를 생성하는 시점에 두 정보가 필요합니다. 자기가 이미 만든 ‘나는 너를’을 봐야 한국어 어순이 자연스럽고, 인코더가 처리한 ‘I love you’를 봐야 무엇을 번역할지 압니다. Masked Self-Attention은 학습 시 전체 정답을 input으로 넣되 -∞ 마스크로 미래 토큰을 못 보게 합니다. Cross-Attention은 Q는 디코더, K·V는 인코더 출력 — 이게 정확히 5주차 Bahdanau attention입니다. 2024-2026 메인스트림 LLM은 디코더-only로 단순화돼서 Cross-Attention이 없고 Masked Self-Attention만 있습니다.

> *Self-Attention 공식 안에 한 가지 디테일이 숨어 있었습니다 — 분모의 √dk. 이게 없으면 Transformer는 학습되지 않습니다.*

## 슬라이드 2-4: √dk로 나누지 않으면 학습이 멈춘다

- Q·K 내적의 분산은 차원 dk에 비례 — dk=64면 표준편차 8, dk=512면 22.6
- 큰 값이 softmax에 들어가면 출력이 거의 one-hot: softmax([10,20,30]) ≈ [0, 0.00005, 0.99995]
- 이때 미분 = softmax·(1-softmax) ≈ 5×10⁻⁵ → 기울기 소실 → 학습 멈춤
- Var(q·k / √dk) = dk/dk = 1 — 차원 무관하게 분산 1로 정규화 → softmax가 부드럽게 퍼짐
- 왜 dk나 dk²은 안 되나? 너무 작아서 모든 score가 비슷해지면 모델이 어떤 단어가 중요한지 구별 못함 (정반대 실패)

**수식:** $$\text{Var}\!\left(\frac{q \cdot k}{\sqrt{d_k}}\right) = \frac{d_k}{d_k} = 1$$

**스피커 노트:**

> Self-Attention 공식 분모의 √dk는 ‘정규화 상수겠지’ 하고 지나치기 쉬운데, 이걸 빼면 Transformer는 학습이 안 됩니다. Q와 K의 각 성분을 평균 0, 분산 1인 독립 변수로 가정하면, 내적 q·k = Σ q_i k_i의 분산이 정확히 차원 dk가 됩니다. 한 항의 분산 1이 dk번 더해지니까요. 표준편차로 보면 dk=64일 때 8, dk=512일 때 22.6입니다. 이 큰 값이 softmax에 들어가면 — softmax([1,2,3])은 [0.09, 0.24, 0.67]로 골고루지만, [10,20,30]을 넣으면 [거의 0, 0.00005, 0.99995]가 됩니다. 한 값에 100% 확률이 몰리는 sharp한 분포가 되죠.
>
> softmax 미분은 σ(1-σ) 형태라 출력이 1에 가까우면 미분이 거의 0으로 수렴합니다. 기울기 소실 — 학습 신호가 사라져요. ‘내가 100% 옳다’고 확신하는 사람한테 ‘틀렸어’라고 해도 듣지 않는 것과 같습니다. 해법은 단순 — √dk로 나누면 분산이 dk/dk = 1로 정규화돼서 차원에 무관하게 같은 분포가 softmax로 들어갑니다. 왜 정확히 √dk인지가 핵심이에요. dk로 나누면 분산이 1/dk로 너무 작아져서 모든 score가 비슷해지고 모델이 중요한 단어를 구별 못합니다.

### Q&A

**Q: QK Norm이나 Focal Attention 같은 새 변형이 왜 등장했나요? √dk로 충분한 줄 알았는데.**

√dk 스케일링은 ‘Q와 K가 평균 0, 분산 1인 i.i.d.’라는 강한 가정 위에 있습니다. 실제 학습 중에는 이 가정이 깨질 때가 많아요. 모델이 커지면 attention logit이 폭발하는 현상이 보고됐는데, Google ViT-22B가 정확히 이 문제로 발산했습니다. QK Norm은 내적 직전에 Q와 K를 L2 정규화해서 cosine similarity로 만듭니다 — 통계 가정 없이 분포가 보장돼요. 학습 가능한 스칼라 γ를 곱해 적절한 temperature를 찾습니다. 2025년 Focal Attention과 Scalable Softmax는 학습 가능한 temperature τ로 한 발 더 나갔어요. √dk는 출발점이지 종점이 아닙니다.

> *Self-Attention과 √dk가 블록의 절반입니다. 나머지 절반 — FFN과 Residual과 LayerNorm — 도 똑같이 중요합니다.*

---

# 3. FFN · Residual · LayerNorm — 블록의 나머지

## 슬라이드 3-1: FFN과 Residual — 블록 파라미터의 2/3 + 깊이의 비결

- Self-Attention은 sequence 차원만 섞는 선형 연산 — 채널 차원 비선형 변환이 따로 필요
- FFN = expand-and-contract: d_model(512) → 4d_model(2048) → d_model — 작업 공간을 일시적으로 4배 넓힌 뒤 압축
- FFN이 블록 파라미터의 ~2/3 (8d²) — 사실적 지식이 여기 저장된다는 분석도 있음 (Geva 2021)
- Residual: y = x + Sublayer(x) — 4주차 ResNet 그대로, '+1' 직통 경로가 기울기 소실 차단
- 한 블록에 residual이 두 번 등장 — Attention sub-layer와 FFN sub-layer 각각

![image](/diagrams/week-6/ffn-residual-1.png)

**스피커 노트:**

> Vaswani 원논문 블록 다이어그램을 보면 Self-Attention 위에 FFN이라는 작은 신경망이 있고, 두 부품 모두 입력을 그대로 더해주는 화살표와 정규화 박스에 감싸여 있습니다. 이 나머지 부품들이 없으면 Transformer는 학습되지 않아요. FFN이 왜 필요한가? Self-Attention은 결국 가중합 — 선형 연산입니다. 선형 연산만 쌓으면 깊이의 의미가 없죠. 또 Self-Attention은 sequence 차원에서만 정보를 섞고, 각 토큰의 채널 차원에서 ‘이 정보를 어떻게 가공할까’는 다루지 않아요. Vaswani의 해법은 단순 — 각 위치에 작은 2층 MLP를 붙입니다.
>
> 흥미로운 게 — d_model이 512인데 중간 hidden은 2048입니다. 4배 넓어요. ‘작업 공간을 일시적으로 4배 넓혀 정보를 펼친 뒤, 비선형으로 의미 있는 패턴만 남기고, 다시 압축’하는 거예요. 좁은 책상에서 자료 두 장도 못 펼치지만, 큰 회의실에서 펼쳐놓고 정리한 뒤 USB 한 개로 압축하는 것과 비슷해요. FFN이 블록의 약 67%, 거의 2/3를 차지합니다. Geva 2021은 이걸 key-value memory로 해석해서 ‘파리는 프랑스의 수도’ 같은 사실적 지식이 FFN에 저장된다고 분석했고, ROME, MEMIT은 FFN의 특정 행을 수정해서 LLM 지식을 편집하는 데 성공했습니다.
>
> 두 번째 핵심 부품 Residual. 4주차 ResNet 그대로예요. y = x + Sublayer(x). chain rule에서 ‘+1’이 곱셈 chain을 우회하는 직통 경로를 만들어 기울기 소실을 막습니다. 한 블록 안에 residual이 두 번 — Attention sub-layer와 FFN sub-layer 각각에 — 들어갑니다.

## 슬라이드 3-2: LayerNorm 위치 — Post-LN → Pre-LN → RMSNorm + SwiGLU

**Vaswani 2017 원본 (Post-LN)**
- y = LayerNorm(x + Sublayer(x)) — residual 더한 다음 정규화
- BatchNorm은 가변 길이·작은 배치·padding 문제로 NLP에 부적합 → LayerNorm 채택
- 단점: 깊을수록 출력 layer의 gradient amplification 누적 → 학습 발산 위험
- 조심스러운 learning rate warmup 필수 — 6층은 OK, 24층부터 까다로움

**2024-2026 표준 (Pre-LN + RMSNorm + SwiGLU)**
- y = x + Sublayer(LN(x)) — 정규화 다음 sub-layer, residual은 마지막에
- Warmup 거의 불필요, GPT-3 96층·Llama 80층이 가능해진 이유
- RMSNorm: 평균 빼기 생략 — 7-64% 빠름, 성능 동등 (Llama·Mistral·Gemma·DeepSeek)
- SwiGLU: ReLU 대신 Swish(xW_g)⊙xW_u 게이트 구조 — perplexity 일관되게 낮춤

![image](/diagrams/week-6/ffn-residual-3.png)

**스피커 노트:**

> 마지막 부품 LayerNorm. 2주차 BatchNorm을 NLP에 그대로 쓰면 안 됩니다. 가변 길이 + padding으로 통계가 왜곡되고, batch가 작으면 noisy하고, 학습-추론 mismatch가 있어요. PowerNorm 분석에 따르면 BN으로는 Transformer 학습이 불안정합니다. LayerNorm은 batch 차원 대신 한 sample 안의 feature 차원을 따라 평균과 분산을 계산해서 batch 크기와 padding 영향 무관해요.
>
> 그런데 위치가 결정적이에요. Vaswani 원본은 Post-LN — residual 더한 다음 LayerNorm. Xiong 2020 분석에 따르면 Post-LN은 출력에 가까운 layer의 gradient amplification이 깊이에 누적돼서 BERT-base 12층까진 견디지만 GPT-3 96층은 못 갑니다. 해법은 한 줄 위치 변경 — LayerNorm을 sub-layer 앞에 둡니다. Pre-LN. GPT-3 96층, Llama 3 80층, DeepNet 1000층 학습이 가능해진 이유예요. GPT-2 이후 거의 모든 LLM이 Pre-LN을 씁니다.
>
> 한 발 더 나간 게 RMSNorm. Zhang & Sennrich 2019의 가설은 ‘LayerNorm 효과는 거의 전부 re-scaling에서 나오고, 평균 빼기는 불필요하다’였어요. 평균 계산 생략으로 7-64% 빠르고, 성능은 동등하거나 우위. Llama 1·2·3, Mistral, Gemma, Qwen, PaLM, DeepSeek-V3 — 2024-2026 거의 모든 오픈소스 LLM의 표준입니다. FFN의 ReLU도 SwiGLU로 진화했어요 — Shazeer는 논문에서 ‘왜 잘 되는지 우리도 모른다, 신의 자비로 돌리겠다’고 적었지만 perplexity가 일관되게 낮아져서 모두 채택했습니다. 골격은 8년째 같아요 — Attention + FFN + Residual + Norm. 디테일만 진화 중입니다.

### Q&A

**Q: 왜 BatchNorm이 NLP에서 안 되고 LayerNorm이 되나요?**

둘은 정규화 축이 다릅니다. BatchNorm은 batch 차원을 따라 같은 채널 값들로 통계를 계산해요. Vision은 이미지 크기 고정 + batch 충분히 커서 잘 맞습니다. NLP는 셋이 다 문제예요 — 가변 길이 + padding으로 통계 왜곡, 작은 배치(8-16)로 noisy, 학습-추론 mismatch. LayerNorm은 한 토큰의 hidden vector 안에서 통계를 내서 batch 크기·sequence 길이·padding 영향이 다 무관합니다.

**Q: FFN을 MoE로 바꾸면 뭐가 좋아지나요? Mixtral이나 DeepSeek-V3가 왜 그걸 쓰나요?**

FFN이 블록 파라미터의 2/3니까 키우면 부담이 폭증합니다. MoE는 FFN을 N개 expert로 분리하고 라우터가 토큰마다 top-2만 활성화합니다. Mixtral 8x7B는 추론 연산이 13B 수준인데 전체 파라미터는 47B예요. DeepSeek-V3는 256개 expert에 top-8. Geva 2021의 key-value memory 해석에 따르면 FFN에 사실적 지식이 저장되니, expert 분리가 자연스럽게 도메인 전문화로 이어집니다. 코드 토큰은 특정 expert로, 수학 토큰은 다른 expert로 가요.

> *Self-Attention + FFN + Residual + LayerNorm — 한 블록이 완성됐습니다. 이제 이 블록을 어떻게 쌓느냐에 따라 두 갈래로 갈라집니다. BERT와 GPT입니다.*

---

# 4. BERT vs GPT — 같은 뿌리, 두 갈래

## 슬라이드 4-1: Mask 행렬 한 줄 차이가 만든 두 패러다임

- BERT (인코더): mask = 0 행렬 — 모든 위치가 모든 위치를 본다 (양방향)
- GPT (디코더): mask = 상삼각 -∞ — 각 위치는 자신과 이전만 본다 (causal)
- Attention(Q,K,V) = softmax((QK^T/√dk) + M) V — M의 모양이 모델 성격을 결정
- 4주차 Transfer Learning 패러다임을 NLP로: 인터넷 텍스트가 라벨 없는 사전학습 데이터

![image](/diagrams/week-6/bert-gpt-3.png)

**스피커 노트:**

> 2018년에 두 연구팀이 거의 동시에 비슷한 발견을 합니다 — 인코더만 따로 떼어내거나, 디코더만 따로 떼어내도 강력한 모델이 만들어진다. 한쪽은 OpenAI GPT-1(6월), 다른 쪽은 Google BERT(10월)입니다. 같은 Transformer 뿌리에서 갈라졌지만 정반대 방향이에요. 핵심 차이가 이 한 장에 다 들어 있습니다 — Attention mask 행렬. BERT는 모두 1인 행렬을 써서 양방향, GPT는 하삼각 행렬로 각 위치가 자기와 이전만 봅니다(인과 마스크). 수식으로 쓰면 똑같은 Attention 공식인데 softmax 들어가기 전 점수에 M을 더하느냐 마느냐 차이입니다. 이 한 줄의 차이가 두 모델을 완전히 다른 방향으로 갈라놓아요. 그리고 두 모델 모두 4주차 Transfer Learning을 NLP로 가져왔어요 — 다만 라벨이 거의 없는 인터넷 텍스트를 사전학습 데이터로 쓸 수 있다는 점이 결정적 차이입니다.

## 슬라이드 4-2: MLM vs Causal LM — 학습 목표와 응용의 갈림

**BERT — 빈칸 채우기 (MLM)**
- 입력 토큰 15%를 [MASK]·랜덤·유지 (80/10/10)로 가려 양방향 문맥으로 추론
- NSP(Next Sentence Prediction)도 함께 — 두 문장 관계 학습 (RoBERTa는 NSP 제거)
- [CLS] 위치 출력에 분류 헤드 → 감정 분석·NER·QA 등 미세조정
- BERT-Base 110M, BERT-Large 340M (BookCorpus + Wikipedia)

**GPT — 다음 단어 예측 (Causal LM)**
- L = -Σ log P(x_t | x_<t) — 가장 단순한 자기지도 신호, 인터넷 텍스트 그대로 활용
- GPT-2 1.5B에서 zero-shot 출현 — 'Translate to French:'만 줘도 번역
- GPT-3 175B에서 In-Context Learning — 프롬프트에 예시 몇 개로 새 작업 수행
- 한 토큰씩 자기회귀 생성 — 이전 출력이 다음 입력이 됨

![image](/diagrams/week-6/bert-gpt-2.png)

**스피커 노트:**

> BERT는 Masked Language Modeling — 빈칸 채우기 시험입니다. 입력 토큰 15%를 무작위로 골라 80%는 [MASK]로, 10%는 랜덤 다른 단어로, 10%는 그대로 둡니다. 이 80/10/10에는 이유가 있어요 — 사전학습엔 [MASK]가 자주 등장하는데 미세조정엔 절대 안 나옵니다. 모델이 ‘[MASK] 자리에 답이 있다’고 외우면 미세조정 때 혼란을 겪죠. 그래서 모델이 어느 토큰이든 항상 의심하고 표현을 갱신하도록 강제합니다. BERT는 [CLS] 토큰 위치 출력에 분류 헤드를 붙여 감정 분석, 개체명 인식, 질의응답을 풉니다.
>
> GPT는 더 단순합니다. Causal Language Modeling — 다음 토큰의 확률을 최대화. ‘이전까지 보고 다음 단어 맞춰라’라는 가장 자연스러운 자기지도 신호예요. 인터넷 텍스트를 그대로 학습에 쓸 수 있습니다. GPT-2 1.5B에서 놀라운 일이 일어났어요 — 미세조정 없이 zero-shot으로 번역, 요약을 합니다. ‘Translate to French: hello world →’ 입력에 ‘bonjour le monde’가 나와요. ‘다음 단어 예측’이 자동으로 다양한 작업을 학습한 거죠. GPT-3 175B에서는 한 발 더 가서 In-Context Learning — 프롬프트에 예시 몇 개만 넣으면 모델이 패턴을 따라합니다. 가중치 업데이트 없이요. 패러다임이 ‘모델을 작업에 맞춰 학습’에서 ‘프롬프트로 작업을 설명’으로 바뀐 거예요.

## 슬라이드 4-3: 왜 디코더-only가 이겼나

- Stage 1 (2018-2020): Task-specific Fine-tuning — BERT 위에 분류 헤드, 작업마다 별도 모델
- Stage 2 (2020-2022): GPT-3 Zero/Few-shot Prompting — 모델 하나에 프롬프트만 바꿈
- Stage 3 (2022-): InstructGPT → ChatGPT → RLHF/DPO — 1.3B InstructGPT가 175B GPT-3 압도
- 디코더-only 승리 이유: 생성이 통합 인터페이스 + ICL과 친화 + KV-cache 효율 + 단순한 사전학습 신호
- 하지만 BERT는 안 죽었다 — 검색·임베딩·RAG의 retriever에서 살아있음 (ModernBERT 2024)

![image](/diagrams/week-6/bert-gpt-6.png)

**스피커 노트:**

> NLP 작업 적용 방식이 세 단계로 진화했습니다. Stage 1 BERT 시대(2018-2020)는 task-specific fine-tuning — 회사가 100가지 작업이면 BERT 사본 100개. Stage 2 GPT-3 시대(2020-2022)는 단일 LLM에 프롬프트만 바꿔서 모든 작업을 풀어요. 모델 사본 0개. Stage 3 ChatGPT 시대(2022-)는 InstructGPT가 연 길입니다. 3단계 학습 — SFT, Reward Model, RLHF. 놀라운 결과: 1.3B InstructGPT가 175B GPT-3보다 사람 선호도에서 더 좋다. 100배 작은 모델이요. ‘크기보다 정렬이 더 효율적’이라는 교훈입니다. 2023년 DPO는 PPO 없이 선호 데이터에서 직접 LM을 최적화하는 더 단순한 방법으로 RLHF 표준이 됐어요.
>
> 왜 디코더-only가 이겼냐? 다섯 이유 누적 — 생성이 통합 인터페이스, ICL과 친화적, KV-cache 효율, 사전학습 신호 단순, GPT 성공이 만든 관성. 2024-2026 frontier는 전부 디코더-only예요. 그런데 BERT가 죽었냐? 아닙니다. 검색·임베딩·RAG retriever에서 오히려 더 중요해졌어요. Sentence-BERT, ColBERT가 표준이고, 2024년 12월 ModernBERT가 본격 후계자로 등장했어요. RAG는 LLM(생성) 앞에 BERT 계열(검색)이 붙는 하이브리드가 표준입니다. 2025년에는 인코더-디코더가 같은 파라미터 예산에서 더 좋은 추론 효율을 낸다는 연구도 나와요 — 역사는 한 바퀴 돕니다.

### Q&A

**Q: InstructGPT가 GPT-3보다 100배 작은데 더 좋다고요? 정렬이 정말 그렇게 중요한가요?**

‘좋다’의 정의에 따라 다릅니다. 학술 벤치마크(MMLU, HellaSwag)에서는 175B GPT-3가 여전히 우위인데, 사람 선호도 평가에서는 1.3B InstructGPT가 압도했어요. 왜? GPT-3는 인터넷 텍스트를 그대로 학습해서 ‘이 글 한 문장으로 요약해줘’에 ‘그래, 한 문장 요약은 이렇게 시작한다…’ 같은 메타 답변을 합니다. 인터넷에 그런 패턴이 흔하니까요. InstructGPT는 RLHF로 ‘사람이 좋아하는 응답’을 직접 학습해 이 mismatch를 해결합니다. 실무적 교훈: 회사가 175B를 RLHF 못해도, 7B를 잘 정렬하면 175B 미정렬 모델보다 사용자 경험이 좋을 수 있어요. Llama 3 8B나 Mistral 7B Instruct가 실제 서비스에 많이 쓰이는 이유입니다.

**Q: BERT가 검색에 왜 더 강한가요? GPT로는 임베딩이 안 되나요?**

기술적으로는 둘 다 가능하지만 BERT 계열이 우위인 이유가 있어요. 첫째 양방향 문맥 — BERT는 한 토큰이 문장 전체를 봐서 [CLS]나 평균 pooling 벡터가 의미를 균형 있게 담아요. GPT는 causal mask 때문에 마지막 토큰만 전체를 보고 앞쪽은 자기 이전만 봅니다. 둘째 학습 목표 — MLM은 ‘이 자리에 어떤 단어가 와야 하나’를 양방향으로 추론하니 문맥 표현이 풍부합니다. Causal LM은 생성 최적화예요. 셋째 효율 — RAG retriever로 ModernBERT-large 400M가 충분한데 Llama 3 8B는 20배 비쌉니다. ChatGPT(생성) 앞에 ModernBERT(검색)가 붙는 RAG 하이브리드가 실무 표준이에요.

> *GPT가 100배씩 커지는 데는 이유가 있었습니다. ‘돈이 많아서’가 아니라 ‘크게 만들면 정확히 얼마나 좋아질지를 수식으로 알 수 있어서’.*

---

# 5. Scaling Law — 왜 LLM은 폭발했나

## 슬라이드 5-1: Kaplan 2020 → Chinchilla 2022 — 멱법칙의 두 라운드

- Kaplan 2020: 손실 L(N), L(D), L(C) 모두 멱법칙 — '두 배 키우면 항상 같은 비율로 좋아진다'
- Kaplan 결론: 큰 모델이 sample-efficient → 컴퓨트의 대부분을 N에 투자 (GPT-3 175B / 300B 토큰)
- Chinchilla 2022: 400+ 모델 학습 결과 → N* ∝ C^0.5, D* ∝ C^0.5 — N과 D를 1:1로 키워라
- 70B Chinchilla(1.4T 토큰)가 280B Gopher(300B 토큰)를 MMLU 7%p 차이로 압도 — 작은 모델 + 많은 데이터의 승리
- 경험칙: 파라미터 1개당 약 20 토큰 = compute-optimal 기준선

**수식:** $$L(N) \approx (N_c/N)^{0.076}, \quad L(D) \approx (D_c/D)^{0.095}, \quad C \approx 6 \cdot N \cdot D$$

![image](/diagrams/week-6/scaling-law-1.png)

**스피커 노트:**

> GPT-2 1.5B에서 GPT-3 175B로 100배 커진 게 그냥 ‘OpenAI가 돈이 많아서’가 아니에요. 2020년 OpenAI Kaplan 팀이 발견한 Scaling Law가 청사진을 줬습니다. 팀은 파라미터 768개부터 15억까지, 데이터 2200만 토큰부터 230억까지, 7차수에 걸쳐 수백 개 Transformer를 학습시켜서 손실 변화를 관찰했어요. 결과는 단순했습니다 — 손실이 모델 크기 N, 데이터 양 D, 컴퓨트 C 각각에 대해 멱법칙. ‘두 배 키우면 항상 같은 비율로 좋아진다’. 시험 오답이 100 → 90 → 81로 매번 0.9배씩 줄어드는 식이에요. 학습 컴퓨트는 C ≈ 6·N·D로 어림셈할 수 있어요. Kaplan의 결론은 ‘큰 모델이 sample-efficient하니 컴퓨트의 대부분을 N에 투자해라’였습니다. 그래서 GPT-3가 175B 파라미터를 단 300B 토큰으로 — 파라미터당 1.7토큰만 — 학습됐어요.
>
> 그런데 2022년 DeepMind Hoffmann 팀이 정반대 결론을 냈습니다. 400개 이상 모델을 다양한 조합으로 학습한 결과, 같은 컴퓨트에서 N과 D를 1:1로 키워야 손실이 최소화돼요. 경험칙으로 ‘파라미터 1개당 약 20 토큰’. 증거가 충격적이었어요 — 70B Chinchilla(1.4T 토큰)가 같은 컴퓨트로 학습한 280B Gopher(300B 토큰)를 MMLU 7%p로 압도. 모델은 4배 작지만 데이터는 4배 많았죠. ‘머리 좋은 학생이라도 책 한 권만 보고는 시험을 잘 볼 수 없다’ — 머리에 비례한 양의 책이 필요한 거예요.

## 슬라이드 5-2: 2024-2026 — 축이 바뀌었다

- Llama 3 8B/405B 모두 15T 토큰 over-train — Chinchilla optimal의 75배 → 추론 비용 절감 우선
- Data Wall: 인터넷 공개 텍스트가 2026-2032년 학습 수요와 만난다 → 합성 데이터·model collapse 위험
- o1/o3/DeepSeek-R1: Test-Time Compute 새 축 — '답하기 전 더 오래 생각' o1 AIME 74%→ o3 96.7%
- Emergent Ability (Wei 2022): 임계 규모에서 갑자기 능력 점프 vs Schaeffer 2023 반박: ‘metric 착시’
- 스케일은 죽지 않았다, 축이 바뀌었다 — 학습 컴퓨트에서 추론 컴퓨트로

![image](/diagrams/week-6/scaling-law-3.png)

**스피커 노트:**

> 2024-2026 현재 풍경이 또 바뀌고 있어요. 첫째 Meta Llama 3 8B와 405B는 둘 다 15T 토큰으로 학습됐습니다. 8B의 Chinchilla optimal은 200B인데 그 75배예요. 왜? 학습은 한 번이지만 추론은 매일 수십억 번 일어납니다. 작은 모델을 더 오래 학습하면 학습은 손해지만 운영 비용이 영구적으로 싸져요. ‘compute-optimal’이 학습 최적이지 총비용 최적은 아닙니다.
>
> 둘째 Data Wall. Epoch AI 2024 분석에 따르면 인터넷 공개 텍스트가 2026-2032년 사이 학습 수요와 만납니다. ‘데이터를 더 던지면 좋아진다’ 축이 한계에 다가가요. 합성 데이터가 대안인데 수학·코딩처럼 정답 검증 가능한 영역엔 효과적이지만 일반 글쓰기는 model collapse 위험이 있습니다.
>
> 셋째이자 가장 큰 변화 — Test-Time Compute가 새 스케일링 축으로 등장했어요. OpenAI o1, o3, DeepSeek-R1은 모두 같은 발상 — 답하기 전 더 오래 생각하게 한다. o1은 AIME 단일 응답 74%, reranking 시 93%. o3는 2024년 AIME 96.7%. 같은 모델로도 추론 시간을 10배 늘리면 성능이 크게 오르는 게 새 멱법칙이 되고 있습니다.
>
> Emergent Ability 논쟁도 있어요. Wei 2022는 ‘특정 규모를 넘으면 능력이 갑자기 나타난다’고 주장했고, 물이 99°C에서 100°C로 갑자기 기체가 되는 비유를 썼습니다. Schaeffer 2023은 ‘모델 성질이 아니라 metric 성질이다’ — Exact Match 같은 비선형 metric에서만 점프가 보이고 Edit Distance 같은 연속 metric으론 부드러운 곡선이라고 반박했어요. 두 입장 모두 옳습니다. 손실은 부드럽게 줄지만 사용자 입장에선 ‘산수 못함→함’의 전환이 점프처럼 느껴져요. 핵심: 스케일은 죽지 않았어요. 2020 Kaplan → 2022 Chinchilla → 2024 Llama over-train → 2024-2025 test-time compute. 축이 바뀌어왔지만 ‘컴퓨트를 늘리면 좋아진다’는 큰 그림은 깨지지 않았습니다.

### Q&A

**Q: Test-time compute가 스케일링의 새 축이라는 게 정확히 무슨 뜻인가요?**

단순히 천천히 출력하는 게 아닙니다. o1·o3·DeepSeek-R1 같은 reasoning 모델은 ‘chain-of-thought reasoning’을 모델 안에 내재화해서 최종 답 전에 긴 사고 과정을 토큰으로 생성합니다. 같은 o1 모델로 추론 토큰을 10배 늘리면 AIME 정확도가 거의 선형으로 증가해요 — 학습 컴퓨트와 별개의 새 축입니다. 이게 모델 학습 비용과 무관하다는 점이 중요한데, ‘난이도 높은 문제에만 더 많은 추론 토큰 할당’이 가능해져요. DeepSeek-R1은 이걸 ‘pure RL from base model’로 풀었고 2025년 가장 큰 알고리즘 혁신 중 하나입니다.

**Q: Emergent ability 논쟁의 실용적 결론이 뭔가요?**

양쪽 다 옳습니다. Schaeffer가 맞는 부분 — 손실 자체는 부드럽게 줄어들고 BIG-Bench의 emergent 후보 29개 중 25개가 metric을 바꾸면 emergence가 사라졌어요. Wei가 맞는 부분 — 사용자 입장에서는 분명한 점프가 있습니다. ‘프랑스어로 50%만 맞춘 번역’은 사실상 못 한 거예요. 실무 함의: 첫째 metric 선택이 결정적, Exact Match만 보면 부분적 발전을 놓침. 둘째 ‘이 능력을 작은 모델에서 측정 가능한가’가 중요 — 측정 가능하면 큰 모델 능력을 예측 가능. 셋째 새 모델 출시 후 ‘갑자기 생긴 능력’에 놀라기보다 ‘metric 선택 때문일 수도’라는 회의적 시선이 필요해요.

> *여기까지가 6주 커리큘럼의 마지막 토픽입니다. 이제 6주 전체를 한 번 돌아보고 마무리하겠습니다.*

---

## Closing

6주 동안 우리는 한 가지 큰 그림을 그렸습니다. 1주차에서 AI/ML/DL을 구분하고 선형·로지스틱 회귀로 시작해서, 2주차에 그 로지스틱 회귀를 뉴런으로 일반화하고 역전파로 학습했어요. 3-4주차는 그 신경망을 이미지에 특화시켜서 CNN과 ResNet을 봤고, 5주차에서 시퀀스 데이터로 넘어가서 RNN과 LSTM, 그리고 attention을 만났습니다. 오늘 6주차는 그 attention만 남기고 RNN을 빼면 어떤 일이 생기는지 봤어요. Self-Attention, FFN, Residual, LayerNorm이라는 네 부품으로 만든 Transformer 블록이 BERT와 GPT로 갈라졌고, GPT 계열이 Scaling Law를 따라 100배씩 커지면서 ChatGPT, Claude, Gemini 같은 LLM 시대를 열었습니다.

4주차에서 본 Transfer Learning과 Residual Connection이 6주차에서 사전학습 패러다임과 Transformer 블록으로 그대로 살아 있다는 걸 봤죠. 8년이 지난 지금도 Vaswani 2017의 골격은 변하지 않았어요 — RMSNorm, RoPE, GQA, SwiGLU, Flash Attention 같은 디테일만 진화했습니다. 이걸 이해했다는 건 현대 AI의 척추를 봤다는 뜻이에요.

다음 단계로 가고 싶은 분은 두 갈래가 열려 있습니다. 하나는 modality 확장 — Vision Transformer, multimodal LLM, diffusion 모델로 가는 길. 다른 하나는 정렬 — RLHF, DPO, reasoning RL로 가는 길. 6주 커리큘럼은 여기서 끝나지만, 우리가 본 토큰화부터 Scaling Law까지의 흐름이 다음 어떤 모델을 보더라도 출발선이 될 겁니다. 6주 동안 함께 따라와주셔서 감사합니다.

### 핵심 키워드

`Transformer` · `Self-Attention` · `디코더-only` · `Scaling Law`
