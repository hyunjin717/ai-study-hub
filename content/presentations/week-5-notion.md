# Week 5: NLP 기초 & Attention — 텍스트를 다루는 신경망의 진화

> **이번 주 핵심 질문:** 텍스트라는 비정형 데이터를 신경망이 어떻게 다룰 수 있게 됐고, RNN의 병목이 어떻게 Attention으로 풀렸는가?
>
> 서사 흐름: 원-핫의 한계 → Word2Vec 분산 가설 → Contextual Embedding(BERT, Sentence-BERT, RAG) → Vanilla RNN과 기울기 소실 → LSTM Cell State(ResNet과 같은 원리) → Seq2Seq Bottleneck → Bahdanau Attention → Q/K/V와 √d_k.

## Opening (75초)

안녕하세요. 지난 4주차까지 우리는 vision AI 영역에 있었습니다. CNN의 inductive bias, ResNet의 skip connection, Transfer Learning, 데이터 증강까지 — 이미지를 다루는 도구들을 정리했죠. 오늘 5주차부터는 도메인이 바뀝니다 — '텍스트', 즉 자연어로 넘어갑니다. 흥미로운 건, 4주차에서 배운 ResNet의 skip connection이 오늘 LSTM의 cell state에서 같은 원리로 다시 등장한다는 점입니다. 깊이 축에서 곱셈 chain을 우회하던 발상이, 이번엔 시간 축에서 똑같이 작동해요. 그리고 오늘의 마지막 주제 Attention은 다음 주 Transformer로 직접 이어지는 다리입니다.

세 파트로 진행합니다.
1. **텍스트를 숫자로 — 토큰화와 임베딩**
2. **시퀀스를 처리하다 — RNN과 LSTM**
3. **Bottleneck을 풀다 — Attention**

한 줄기로 묶이는 이야기는 '텍스트라는 비정형 데이터를 신경망이 다룰 수 있게 하는 표현의 진화'입니다.

---

# 1. 텍스트를 숫자로 — 토큰화와 임베딩

## 슬라이드 1-1: 원-핫 인코딩의 한계 — 차원 폭발과 의미 무관성

- 토큰화로 'I love NLP' → [5, 312, 4789] 같은 정수 ID 시퀀스를 얻음. 그러나 정수 크기 자체에는 의미가 없음 — 'love'가 'I'의 62배 큰 의미가 아님
- 1주차에서 배운 원-핫 인코딩을 단어에 적용하면? 어휘 5만 개면 단어 하나가 5만 차원 벡터, 한 자리만 1, 나머지 49,999개 자리가 0 — 메모리의 99.998%가 낭비
- 더 근본적인 문제: 두 단어의 코사인 유사도가 항상 0. 'dog'·'puppy'와 'dog'·'apple'이 완전히 똑같이 무관한 것으로 처리됨. 의미 관계 표현 불가
- 해결: V차원 sparse 벡터를 d차원 (보통 100~768) dense 벡터로 매핑하는 학습 가능 행렬 E ∈ ℝ^(V×d). 단어 ID i를 E의 i번째 행으로 lookup
- 비유: 어휘 사전은 학교 도서관의 책 목록. 사물함 번호(원-핫 ID)는 무작위지만 사물함 위치(임베딩 벡터)는 비슷한 친구들끼리 가까이 모이도록 배치하는 것

![image](/diagrams/week-5/text-embedding-2.png)

**스피커 노트:**

> 텍스트를 신경망에 넣으려면 결국 숫자 벡터로 바꿔야 합니다. 토큰화로 'I love NLP'를 [5, 312, 4789] 같은 정수 ID 시퀀스로 만든 뒤, 이 정수 ID를 어떻게 신경망 입력으로 쓸지가 첫 질문이에요. 정수를 그대로 넣으면 안 됩니다 — 'love'가 312이고 'I'가 5인데, 이 숫자 크기는 그냥 사전 안에서의 임의 ID일 뿐, 'love'가 'I'의 62배 큰 의미를 갖는 게 아니거든요. 1주차에서 범주형 변수를 다룰 때 배운 원-핫 인코딩이 자연스러운 첫 후보입니다. 어휘 크기가 V라면 단어 i를 i번째 자리만 1이고 나머지는 0인 길이 V 벡터로 표현하는 거죠.
>
> 그런데 원-핫이 단어에서는 두 가지 큰 한계에 부딪힙니다. 첫째 차원 폭발. 영어 어휘만 5만 개, BPE 어휘는 보통 30k~100k예요. 단어 한 개를 5만 차원 벡터로 표현하면 입력층 가중치가 단번에 5천만 개가 됩니다. 그것도 한 단어를 처리하기 위해서고, 메모리의 99.998%가 0으로 낭비되는 구조예요. 둘째이자 더 근본적인 문제는 의미 관계를 전혀 표현 못한다는 겁니다. 두 원-핫 벡터의 내적은 1이 있는 자리가 다르면 항상 0이라, 코사인 유사도도 0이에요. 즉 'dog'과 'puppy'가 'dog'과 'apple'만큼이나 무관한 것으로 처리됩니다. 의미적으로 가까운 단어와 먼 단어를 구분할 방법이 없는 거예요.
>
> 해결책은 발상의 전환입니다. 어휘 크기 V차원의 sparse 원-핫 벡터를 훨씬 작은 d차원의 dense 벡터로 매핑하자 — 보통 d는 100에서 768 사이입니다. 학습 가능한 행렬 E를 V×d 크기로 두고, 단어 i의 임베딩은 E의 i번째 행을 그대로 가져오는 거예요. 이게 lookup이라고 부르는 연산입니다. 비유하자면 학교 사물함이에요 — 사물함 번호(원-핫 ID)는 그냥 무작위 일련번호지만, 사물함의 실제 위치(임베딩 벡터)는 친한 친구들끼리 가까이 모이도록 배치하는 거죠. 이 행렬 E를 어떻게 학습할 것인가가 이 토픽의 나머지 이야기입니다. 그리고 이 매핑이 잘 되어 있으면 단어 사이의 의미 관계가 벡터 사이의 거리와 방향으로 자연스럽게 표현됩니다.

## 슬라이드 1-2: Word2Vec — 분산 가설을 신경망으로 구현하다

- Firth(1957) 인용: 'You shall know a word by the company it keeps' — 단어는 함께 다니는 친구를 보면 안다. 분산 가설(Distributional Hypothesis)의 출발점
- Mikolov(2013) Word2Vec: 주변 단어를 잘 예측하는 dense 벡터를 학습하면 그 벡터가 곧 의미를 담는다. CBOW(주변→중심)와 Skip-gram(중심→주변) 두 구조
- Skip-gram 한계: softmax 분모 합이 어휘 V 전체 — V=10⁶이면 한 학습 스텝마다 백만 번 내적. Negative Sampling으로 해결 — 정답 1개 + 가짜 k개(보통 5~20)로 이진 분류 환원, 수만 배 빠름
- 마법: 학습된 벡터 공간에서 'v_king − v_man + v_woman ≈ v_queen' 같은 의미 산술이 가능. Paris−France+Korea ≈ Seoul도 성립 — 의미가 dense 벡터의 산술 구조에 자연스럽게 인코딩됨
- 왜 결정적인가: 이전의 BoW·TF-IDF 어떤 통계 기법으로도 불가능했던 일. 의미 차원이 선형으로 인코딩된다는 것은 단순 빈도 통계와 본질적으로 다른 표현

**수식:** $$p(w_O \mid w_I) = \frac{\exp(\mathbf{v}_O \cdot \mathbf{v}_I)}{\sum_{w \in \mathcal{V}} \exp(\mathbf{v}_w \cdot \mathbf{v}_I)}$$

![image](/diagrams/week-5/text-embedding-4.png)

**스피커 노트:**

> 그런데 그 임베딩 행렬 E를 어떻게 학습할까? 답은 1957년 언어학에서 이미 나와 있었어요. 영국 언어학자 J.R. Firth의 유명한 한 문장 — 'You shall know a word by the company it keeps.' 단어는 함께 다니는 친구를 보면 안다. '어제 우리는 ___에서 라떼를 마셨다'의 빈칸에 들어갈 수 있는 단어는 카페·스타벅스·커피숍 같은 거고, 이 단어들은 비슷한 문맥에 등장하므로 비슷한 의미를 가진다는 거예요. 이걸 분산 가설(Distributional Hypothesis)이라고 부릅니다. 그런데 이 50년 묵은 통찰을 신경망으로 구현하는 길을 2013년 Tomas Mikolov가 Google에서 두 편의 논문으로 제시했습니다 — Word2Vec입니다.
>
> Word2Vec의 핵심 아이디어는 단순합니다. '주변 단어를 잘 예측하는 dense 벡터를 학습하면, 그 벡터가 곧 의미를 담는다.' 두 가지 구조가 있는데, CBOW는 주변 단어들로 중심 단어를 맞히고, Skip-gram은 중심 단어로 주변 단어들을 각각 예측합니다. 수식으로 보면 Skip-gram의 조건부 확률은 두 단어 벡터의 내적을 softmax로 정규화한 형태예요. 그런데 여기에 함정이 있습니다 — softmax 분모는 어휘 전체 V에 대한 합입니다. 어휘가 백만 개라면 한 번 학습할 때마다 백만 번의 내적 계산이 필요한데, 코퍼스가 수십억 단어면 학습이 사실상 불가능합니다. Mikolov 팀의 영리한 트릭이 Negative Sampling이에요 — '주변 단어를 예측한다'를 '정답 쌍 1개 + 무작위 가짜 쌍 k개(보통 5~20)로 이진 분류'로 바꿔서 한 학습 스텝의 비용을 V에서 k+1로 줄였습니다. 수만 배 빨라진 거예요.
>
> 그리고 학습이 끝나면 가장 놀라운 성질이 등장합니다 — 의미 산술이에요. v_king에서 v_man을 빼고 v_woman을 더하면 v_queen에 가까운 벡터가 나옵니다. 직관: '왕에서 남성성을 뺀 것'이 '왕족이라는 추상 개념'에 가까워지고, 거기에 '여성성'을 더하면 '여왕'이 되는 거예요. 다른 예시도 있어요 — Paris − France + Korea ≈ Seoul, 즉 수도-국가 관계가 벡터 차로 인코딩됩니다. walking − walk + run ≈ running, 현재진행형 어미 같은 문법적 관계도 잡혀요. 이전의 BoW나 TF-IDF 같은 통계 기법으로는 절대 불가능했던 일이에요. 빈도 정보만으로는 'king'과 'queen' 사이의 관계를 잡을 방법이 없으니까요. 의미가 dense 벡터의 산술 구조에 자연스럽게 담긴다는 건 — 단순 빈도 통계와 본질적으로 다른 표현이 가능해졌다는 뜻입니다.

## 슬라이드 1-3: Contextual Embedding과 2024-2026 RAG 표준

- 정적 임베딩의 한계: '배가 고프다'·'배를 타다'·'배를 먹다'의 세 의미가 한 벡터에 욱여넣어짐. Word2Vec은 다의어를 못 풀음 — 단어당 고정 벡터 1개
- ELMo(2018) bi-LSTM → BERT(2019) Transformer 인코더로 진화. MLM(15% 단어 [MASK]로 가리고 맞히기)으로 양방향 문맥을 학습. 같은 '배'가 문장에 따라 완전히 다른 벡터
- Sentence-BERT(2019): BERT는 단어별 벡터를 내놓지만 검색은 문장 단위 벡터가 필요. Siamese 구조로 65시간을 5초로 단축 — RAG·의미 검색의 사실상 표준 인프라
- 2024-2026 모던 임베딩: OpenAI text-embedding-3, BGE-M3, Jina v3. 모두 Matryoshka(MRL) 지원 — 1024차원을 256/64로 잘라써도 성능 보존, 벡터 DB 비용 4배 압축
- RAG 파이프라인: chunk 분할 → 임베딩 → 벡터 DB → 쿼리 임베딩 → top-k 검색 → LLM. Hybrid Search(BM25 sparse + dense embedding)가 SOTA — 키워드는 BM25, 의미는 dense

![image](/diagrams/week-5/text-embedding-6.png)

**스피커 노트:**

> 그런데 Word2Vec, GloVe, FastText 같은 정적 임베딩에는 결정적 한계가 있어요 — 다의어 문제입니다. 한국어 '배'를 보세요. '배가 고프다'의 배(腹), '배를 타다'의 배(船), '배를 먹다'의 배(梨). 의미가 완전히 다른 세 가지인데 Word2Vec은 단어당 벡터 1개라 세 의미를 모두 한 벡터에 욱여넣습니다. 그 결과 '배'의 벡터는 세 의미의 평균 어딘가가 되어 어느 의미에도 정확하지 않아요. 영어 'bank'(강둑/은행), 'play'(놀다/연극)도 마찬가지입니다. 해결책은 2018년 ELMo가 처음 보여줬어요 — 양방향 LSTM 언어 모델로 단어 벡터를 문장 안 문맥에 따라 동적으로 생성. 그리고 2019년 BERT가 ELMo의 아이디어를 Transformer 인코더 위에 올렸습니다. Self-Attention으로 문장의 모든 단어가 서로를 참조하니까 진정한 양방향 문맥이 자연스럽게 처리되고, MLM(Masked Language Modeling)으로 — 입력 문장의 15% 단어를 [MASK]로 가리고 맞히게 — 학습합니다. 같은 '배'가 문장에 따라 완전히 다른 벡터를 갖게 되는 거죠. 이게 contextual embedding이에요. Word2Vec이 단어별 사진 한 장씩이라면, contextual은 단어가 등장한 매 순간을 새로 찍는 동영상이라 보면 됩니다.
>
> 여기서 한 단계 더 — Sentence Transformers 이야기입니다. BERT는 단어별로 벡터를 내놓는데, 검색 시스템은 보통 문장이나 문서 단위 벡터가 필요해요. 순진하게 BERT로 두 문장 유사도를 비교하면 두 문장을 함께 인코딩해야 해서 10,000 문장 검색에 65시간이 걸립니다. Reimers와 Gurevych의 2019년 Sentence-BERT는 Siamese network 구조로 각 문장을 독립적으로 임베딩하고 코사인 유사도로 비교하게 했어요. 65시간이 5초로 단축됐고, 이게 RAG와 의미 검색의 사실상 표준 인프라가 됐습니다. 그리고 2026년 현재 모던 임베딩 모델들 — OpenAI text-embedding-3, BGE-M3, Jina v3 — 은 모두 Matryoshka 표현 학습을 지원해요. 1024차원 임베딩을 256차원이나 64차원으로 잘라서 써도 성능 저하가 적도록 학습한다는 발상입니다. 벡터 DB 저장 비용을 4배 압축할 수 있고, 64차원으로 빠른 후보 추리기 → 1024차원으로 정밀 재정렬하는 두 단계 검색이 가능해집니다. RAG 파이프라인은 — 문서를 chunk로 분할, 임베딩 모델로 벡터화, 벡터 DB(Pinecone·Weaviate·pgvector)에 저장, 쿼리도 같은 모델로 벡터화, 코사인 유사도 top-k 검색, LLM에 함께 넣어 답변 생성 — 의 6단계예요. SOTA는 Hybrid Search입니다 — dense embedding(의미)과 BM25(키워드)를 결합. 의미는 dense가, 정확한 키워드 매칭은 sparse가 책임지는 분업이에요.

### Q&A

**Q: Word2Vec의 'v_king − v_man + v_woman ≈ v_queen' 같은 의미 산술이 정말 의미를 잡는 건가요, 아니면 통계적 우연인가요?**

결론부터 말하면 — 부분적으로 의미를 잡는 건 맞지만, 통계적 구조에 강하게 의존하므로 '의미 그 자체'를 인코딩한다고 단언하긴 어렵습니다. Word2Vec의 학습은 결국 '함께 등장하는 단어들의 통계'에 기반하고, 의미 산술이 작동하는 이유는 영어 코퍼스에서 'king/queen', 'man/woman' 페어가 비슷한 문맥에서 대칭적으로 등장하기 때문이에요. 즉 분산 가설이 통계 분포에 잘 반영된 경우에만 산술이 성립합니다. Levy와 Goldberg(2014)의 분석은 Skip-gram + Negative Sampling이 본질적으로 PMI(Pointwise Mutual Information) 행렬의 암묵적 분해와 동등하다는 걸 보였는데, 즉 의미 산술은 단어 동시출현 통계의 선형 구조에서 나오는 현상이에요.

반면 한계도 명확합니다. 2019년 Nissim 등의 분석은 'king − man + woman'을 진짜로 계산해보면 가장 가까운 단어가 종종 'king' 자기 자신이고, 자기 자신을 후보에서 제외해야 'queen'이 나오는 일이 많다는 걸 지적했어요. 또 비유추론이 잘 안 되는 영역도 많습니다 — 직업·국가·시제 같은 깨끗한 통계 패턴은 잡지만, 사회·문화·맥락 의존 개념은 잡기 어렵습니다. 그래서 현대 임베딩(BERT 계열, text-embedding-3 등)은 더 풍부한 contextual representation을 만들어 이 한계를 우회하지만, 산술 구조 자체는 여전히 흥미로운 진단 도구로 쓰여요. 핵심 메시지는 — Word2Vec의 산술은 '통계의 우연'은 아니지만, '의미의 본질'도 아니다. 분산 가설이 잘 적용되는 영역에서만 보이는 통계적 규칙성입니다.

**Q: 정적 임베딩에서 contextual embedding으로 가는 결정적 이유가 뭔가요? 다의어 처리 외에 다른 본질적 차이가 있나요?**

다의어 처리는 가장 눈에 띄는 차이지만 사실 빙산의 일각이에요. 더 본질적인 차이는 '단어 의미가 문맥의 함수인가, 아닌가'라는 인식론적 가정의 차이입니다. 정적 임베딩은 '단어 = 고정된 의미를 가진 원자적 단위'를 가정하는데, 이건 사전적 정의에 가까운 관점이에요. Contextual embedding은 '단어 의미는 문맥과 함께 발생하는 것'을 가정합니다 — 같은 'run'이라도 'I run a marathon'과 'I run a company'와 'rivers run dry'에서 의미가 다 다르고, 더 미묘하게 'I love you'에서 'love'는 친구한테 말할 때와 연인한테 말할 때 톤이 다른데, contextual embedding이 그 미세한 차이까지 분리해 표현해요.

구체적으로 BERT가 가능하게 한 것들을 보면 — (1) 어순과 통사 구조 인식: '개가 사람을 물었다'와 '사람이 개를 물었다'의 단어 집합이 같아도 토큰별 벡터가 완전히 달라집니다. (2) 장거리 의존성: 'The dog that the cat chased was tired'에서 'was'가 'dog'에 일치하는 문법 정보를 포착. (3) 화용론적 미묘함: 같은 단어라도 부정문, 비꼬는 톤, 가정법 등에서 다르게 표현. (4) 도메인 특화 의미: 의료 텍스트의 'positive'(양성/긍정), 금융의 'bull'(황소/상승장) 같은 도메인별 변형. 그리고 실용적으로 BERT 이후 모든 SOTA NLP 시스템 — 검색, 분류, 번역, 챗봇 — 이 contextual embedding으로 전환됐어요. 정적 임베딩은 가벼움이 필요한 임베디드 환경, BM25 같은 sparse retrieval의 보조 신호 정도에서만 살아남았습니다. 결정적 이유는 '의미는 문맥에 살아있다'는 언어학적 진실에 더 가까운 표현이기 때문이에요.

**Q: Matryoshka Embedding이 RAG 인프라에 왜 그렇게 중요한가요? 그냥 작은 모델 쓰면 안 되나요?**

Matryoshka가 핵심인 이유는 '한 번 학습해서 여러 차원으로 동시에 쓸 수 있다'는 인프라 유연성입니다. RAG 시스템의 운영 비용 구조를 보면 명확해져요. 벡터 DB에 1억 개 문서 chunk를 저장한다고 칩시다. 1024차원 float32라면 chunk당 4KB, 1억 개면 400GB 메모리·디스크입니다. 이걸 256차원으로 줄이면 100GB로 4배 절감되는데, '작은 모델로 처음부터 256차원을 만들면 되지 않냐'고 물을 수 있어요. 답은 — 그렇게 하면 정확도가 떨어집니다. 일반적으로 임베딩 모델은 클수록 더 풍부한 표현을 학습하고, 차원이 클수록 정밀합니다.

Matryoshka의 우아함은 '큰 모델로 학습하되, 앞쪽 K차원만 잘라도 의미가 보존되도록 손실 함수를 설계'한 점이에요. 그래서 한 번 학습한 1024차원 임베딩을 — 빠른 후보 검색에는 64차원으로 잘라 쓰고, 정밀 재정렬에는 1024차원 그대로 쓸 수 있습니다. 이게 두 단계 검색(coarse-to-fine retrieval)을 가능하게 해요. 64차원으로 1억 개 문서를 5ms 안에 후보 1000개 추리고, 그 1000개에 대해서만 1024차원 정밀 비교를 하면 — 전체 정확도는 1024차원 단독 검색의 99% 이상을 유지하면서 latency는 10배 이상 빨라집니다. 또 운영 측면에서 '같은 임베딩 모델로 여러 정확도/비용 tier 서비스를 동시에 제공'할 수 있어요. 무료 사용자에겐 256차원, 유료에겐 1024차원 같은 식으로요. 2026년 현재 OpenAI text-embedding-3, Voyage 4, Cohere v4, Jina v5, Gemini Embedding 2가 모두 Matryoshka를 채택한 이유가 이거예요 — 'embedding-as-a-service'에서 이 유연성이 비용 경쟁력의 핵심이 됐습니다.

> *단어를 의미 있는 dense 벡터로 만드는 길까지 봤습니다. 그런데 단어 하나가 아니라 문장 전체를 다루려면? 순서가 있는 시퀀스를 처리하는 새로운 구조가 필요합니다. 그게 다음 토픽 RNN과 LSTM이에요.*

---

# 2. 시퀀스를 처리하다 — RNN과 LSTM

## 슬라이드 2-1: Vanilla RNN과 기울기 소실 — 곱셈 chain의 시간 버전

- 시퀀스 데이터의 도전: 길이 가변 + 문맥 의존 + 순서가 의미를 결정. '개가 사람을 물었다' vs '사람이 개를 물었다' — 단어 집합 같아도 의미 정반대
- RNN 핵심: 같은 작은 신경망을 시간 단계마다 재사용 + 이전 출력을 다음 입력 일부로 넘김. 은닉 상태 h_t = tanh(W_hh · h_{t-1} + W_xh · x_t + b)로 '지금까지 본 모든 입력의 요약' 유지
- BPTT(시간 축 역전파): T 시간 단계 시퀀스 = T층 깊은 네트워크. 시간 t의 손실을 W_hh로 미분하면 ∂h_k/∂h_{k-1}의 곱셈 chain이 등장
- 기울기 소실: 각 항이 0.5라면 0.5^50 ≈ 8.9×10^-16 — 거의 0. 50 단어 떨어진 정보가 학습 신호로 전달이 안 됨. 100명이 줄 서서 50%만 메시지 전달하면 100번째는 0.5^100 ≈ 10^-30
- Bengio 1994: 'long-term dependency'와 'efficient training'은 본질적 trade-off — RNN 구조 자체의 구조적 한계임을 수학적으로 증명. 우연이 아닌 이유

**수식:** $$h_t = \tanh(W_{hh} h_{t-1} + W_{xh} x_t + b_h)$$

![image](/diagrams/week-5/rnn-lstm-2.png)

**스피커 노트:**

> 텍스트라는 도메인의 도전을 정리하면 두 가지예요. 첫째 길이가 가변적입니다 — '안녕'은 두 글자, 긴 문장은 50단어 넘어요. 2주차에서 배운 MLP는 고정 크기 입력을 가정하니까 그대로는 안 들어갑니다. 둘째이자 더 중요한 건 — 순서가 의미를 결정한다는 점입니다. '개가 사람을 물었다'와 '사람이 개를 물었다'는 단어 집합이 똑같지만 의미는 정반대잖아요. 단순히 가방에 단어 던져 넣은 BoW로는 절대 못 잡습니다. 가장 단순한 시도는 '문장을 0으로 패딩해서 고정 크기로 만들고 MLP에 넣자'인데, 이건 두 가지로 망가져요 — 파라미터가 30k×1000=3천만 개로 폭발하고, 더 본질적으론 같은 '고양이'라는 단어가 1번 위치에 있을 때와 50번 위치에 있을 때 다른 뉴런이 반응한다는 점입니다. 즉 단어의 의미를 위치와 따로 배워야 해서 일반화가 안 되는 거예요.
>
> 발상의 전환은 — '같은 작은 신경망을 시간 단계마다 재사용하면서, 이전 단계 출력을 다음 입력 일부로 넘기자'입니다. 이렇게 하면 길이가 달라도 같은 가중치 한 벌만 있으면 되고, 단어 의미를 위치와 무관하게 배우며, 멀리 떨어진 단어 정보도 '기억'으로 도달할 수 있어요. 이 구조가 RNN, 순환 신경망입니다. 핵심은 은닉 상태 h_t — '지금까지 본 모든 입력의 요약'이라고 생각하면 됩니다. 수식은 h_t = tanh(W_hh × h_{t-1} + W_xh × x_t + b)예요. 새 은닉 상태는 이전 상태에 가중치를 곱한 것 + 현재 입력에 가중치를 곱한 것에 tanh를 씌운 것. 결정적 포인트는 W_hh, W_xh가 모든 시간 단계에서 같은 값이라는 거예요 — 시간 축 가중치 공유입니다. 이걸 시간 축으로 펼치면 T 단계짜리 시퀀스는 T층짜리 깊은 네트워크와 같습니다.
>
> 이 RNN을 학습시키려면 2주차의 역전파를 시간 축으로 확장해야 해요. 이걸 BPTT, Backpropagation Through Time이라고 부릅니다. 그런데 여기서 본질적 문제가 등장합니다. 시간 t의 손실을 W_hh로 미분하면 연쇄 법칙에 의해 ∂h_k/∂h_{k-1}의 곱셈 chain이 나오는데, 시간 간격이 멀수록 이 행렬을 더 많이 곱해야 합니다. 각 항의 크기가 평균 0.5라면, 50 단계 거슬러 가는 신호는 0.5의 50승, 약 10의 -16제곱 — 사실상 0이 됩니다. 이게 기울기 소실이에요. 100명이 한 줄로 메시지를 전달하는데 각 사람이 50%만 정확히 전달한다면 100번째 사람한테는 0.5의 100승, 10의 -30제곱 — 노이즈만 남는 거랑 똑같습니다. 반대로 항이 1.5라면 1.5의 50승은 6.4×10^8로 폭발해요. Bengio 팀이 1994년에 이게 RNN의 구조적 한계임을 수학적으로 증명했습니다 — long-term dependency 학습과 efficient training 사이에 본질적 trade-off가 있다고요. 우연히 학습이 안 되는 게 아니라 구조가 그렇게 되어 있는 거예요.

## 슬라이드 2-2: LSTM — Cell State와 3개의 Gate, ResNet과 같은 원리

- 발상의 전환: 곱셈 chain을 우회하는 직통 통로를 만들자. LSTM은 시간 단계마다 두 흐름을 유지 — Cell state C_t(장기 기억의 컨베이어 벨트, Olah 비유)와 Hidden state h_t(현재 출력)
- 3개 Gate의 분업: Forget gate f_t(이전 cell state에서 무엇을 지울지), Input gate i_t(새 정보 중 무엇을 쓸지), Output gate o_t(cell state 중 무엇을 내보낼지). 모두 sigmoid 0~1 — 부엌 거름망처럼 차원별로 통과 비율 결정
- 심장 한 줄: C_t = f_t ⊙ C_{t-1} + i_t ⊙ Ĉ_t. f_t≈1, i_t≈0이면 C_t ≈ C_{t-1} — cell state가 곱셈 chain을 거치지 않고 직통으로 흐름
- 결정적 다리: 이 식은 4주차 ResNet의 H(x) = F(x) + x와 같은 원리. ResNet은 깊이 축에서 skip으로 항등 함수를 자명하게, LSTM은 시간 축에서 cell state로 같은 일을 함 — 곱셈 chain을 덧셈 chain으로
- GRU(2014): cell state 없이 hidden state 하나, gate 2개(reset·update)로 간소화. h_t = (1-z_t)⊙h_{t-1} + z_t⊙h̃_t — 비율 합 1, 가중 평균. 파라미터 25% 감소

**수식:** $$C_t = f_t \odot C_{t-1} + i_t \odot \tilde{C}_t$$

![image](/diagrams/week-5/rnn-lstm-3.png)

**스피커 노트:**

> 처방은 두 가지로 갈립니다. 기울기 폭발은 비교적 간단해요 — Pascanu·Mikolov·Bengio(2013)의 gradient clipping이 답입니다. 기울기의 norm이 임계값을 넘으면 자르고, 안 넘으면 그대로. 일종의 안전핀이에요. 오늘날 GPT, LLaMA 같은 LLM 학습에도 norm clipping이 보통 1.0으로 표준 들어갑니다. 그런데 기울기 소실은 clipping으로 안 됩니다 — 사라진 것은 키울 수 없으니까요. 처방은 네트워크 구조 자체를 바꾸는 거예요. 그게 1997년 Hochreiter와 Schmidhuber의 LSTM입니다. 핵심 발상은 단순합니다 — 곱셈 chain을 거치지 않고 정보가 그대로 흘러갈 통로를 만들자. LSTM은 시간 단계마다 두 가지 벡터를 갖고 다닙니다. 하나는 cell state C_t, 장기 기억의 컨베이어 벨트예요. 다른 하나는 hidden state h_t, 현재 단계의 출력. Christopher Olah의 유명한 비유로 — cell state는 공장의 컨베이어 벨트입니다. 부품(정보)이 한쪽에서 들어와 다른 쪽까지 거의 변형 없이 이동하고, 그 위에서 일꾼들(gate)이 무엇을 더하고 뺄지 결정해요.
>
> LSTM의 한 시간 단계 계산을 차례로 따라가 보겠습니다. 먼저 Forget gate — 이전 cell state에서 무엇을 지울까. f_t = sigmoid(W_f · [h_{t-1}, x_t] + b_f). sigmoid라 0에서 1 사이 값이에요. 0이면 완전히 잊고, 1이면 완전히 기억. 부엌의 거름망 같은 거예요 — 입자 크기에 따라 통과시키는 비율이 다른데, forget gate는 차원별로 따로 '이건 잊고 저건 기억해'를 결정합니다. 두 번째 Input gate는 새 정보 중 무엇을 cell state에 쓸지 — i_t = sigmoid(...), 후보값 Ĉ_t = tanh(...). 그리고 핵심 한 줄, LSTM의 심장입니다 — C_t = f_t ⊙ C_{t-1} + i_t ⊙ Ĉ_t. ⊙는 element-wise 곱이에요. 풀어 읽으면 '새 cell state = 이전 cell state에서 forget gate가 살린 부분 + 새 후보에서 input gate가 통과시킨 부분'. 결정적 관찰 — 만약 f_t가 거의 1이고 i_t가 거의 0이면 C_t ≈ C_{t-1}, 즉 cell state가 그대로 다음 단계로 흘러갑니다. 곱셈 chain의 행렬 변환을 거치지 않고 직통으로요.
>
> 여기서 4주차와의 다리를 짚고 넘어가야 합니다. 이 식 C_t = f_t ⊙ C_{t-1} + i_t ⊙ Ĉ_t는 4주차 ResNet의 H(x) = F(x) + x와 본질적으로 같은 원리예요. ResNet은 깊이 축에서 skip connection으로 항등 함수를 자명하게 만들었고, LSTM은 시간 축에서 cell state로 같은 일을 합니다. 둘 다 '곱셈 chain을 덧셈 chain으로 바꿔 기울기를 살린다'는 통찰이 적용된 거예요. 깊이 축이냐 시간 축이냐의 차이일 뿐, 본질은 같습니다. 그리고 마지막 Output gate — cell state 중 무엇을 hidden state로 내보낼지 결정해서 h_t = o_t ⊙ tanh(C_t). 이렇게 cell state는 장기 기억의 저장소, hidden state는 이번 단계 출력으로 분리한 게 LSTM의 핵심 디자인입니다. 비용은 있어요 — Vanilla RNN의 가중치 행렬이 1개였다면 LSTM은 4개라 학습·추론 모두 약 4배 느리고, 여전히 직렬이라 GPU 병렬화의 이점을 충분히 못 누립니다. 이게 훗날 Transformer가 RNN을 밀어낸 결정적 이유예요.
>
> GRU도 짚고 가겠습니다. 2014년 Cho 팀이 기계 번역 논문에서 제안한 LSTM의 간소화 버전이에요. cell state 없이 hidden state 하나만 유지하고, gate도 2개 — reset gate r_t와 update gate z_t. 후보 hidden state h̃_t = tanh(W · [r_t ⊙ h_{t-1}, x_t])를 만들고, 최종은 h_t = (1-z_t) ⊙ h_{t-1} + z_t ⊙ h̃_t. 풀어 읽으면 '(1-update)만큼 이전 보존 + update만큼 새 후보로 교체'예요. 비율 합이 항상 1이라는 점에 주목하세요 — 일종의 가중 평균입니다. LSTM은 forget과 input을 따로 결정해서 둘이 1로 묶이지 않지만, GRU는 '남길 비율 + 갱신할 비율 = 1'로 묶어서 단순화한 거예요. 가중치 행렬이 LSTM의 4개 대비 3개로 25% 적고, 학습·추론도 25% 빠릅니다. 성능은 거의 동등해서 모바일·임베디드에선 GRU가 자주 선택됩니다. 그리고 마지막으로 2024-2026 트렌드 — RNN의 부활이에요. Mamba(2023)가 selective state space model로 RNN을 현대적으로 재해석했고, Transformer 대비 5배 빠른 추론에 1M 토큰까지 일정 메모리를 달성했습니다. RWKV, Jamba 같은 하이브리드도 활발해요. 흥미로운 관점은 — LSTM cell state, ResNet skip connection, Mamba selective state — 셋 다 '정보를 곱셈 chain 없이 직접 흘려보내는 경로'라는 같은 아이디어입니다. 깊이든 시간이든 어디에 적용하든 같은 원리가 작동해요.

### Q&A

**Q: LSTM의 cell state와 ResNet의 skip connection이 본질적으로 같은 원리라고 했는데, 정확히 어디까지 같고 어디서 갈라지나요?**

둘이 공유하는 핵심은 '곱셈 chain을 덧셈 chain으로 바꿔 기울기 소실을 우회한다'는 메커니즘입니다. ResNet 블록 x_{l+1} = x_l + F(x_l)을 깊이 l에서 L까지 반복 적용하면 x_L = x_l + Σ F(x_i, W_i)로 신호가 덧셈으로 분해되고, ∂x_L/∂x_l = 1 + ∂(Σ F)/∂x_l가 됩니다 — 곱셈으로 시작하지 않고 1이 살아남는 구조. LSTM도 정확히 같아요. C_t = f_t ⊙ C_{t-1} + i_t ⊙ Ĉ_t에서 f_t ≈ 1, i_t ≈ 0이면 C_t ≈ C_{t-1}이 직통으로 흐르고, ∂C_T/∂C_l을 따라가면 forget gate들의 곱이 등장하는데 이게 1에 가깝게 유지되도록 학습되면 신호가 보존됩니다. 두 모델 모두 '곱셈 chain의 본질적 위험'에 대한 같은 형태의 해법이에요 — 단지 ResNet은 깊이 축에, LSTM은 시간 축에 적용했을 뿐.

갈라지는 지점은 '게이팅의 적응성'입니다. ResNet의 skip은 정확히 1이라는 고정된 항등 매핑이에요 — 입력을 그대로 더하고 변하지 않습니다. 반면 LSTM의 forget gate f_t는 입력에 따라 동적으로 결정되는 0~1 값이에요. 즉 LSTM은 '어떤 정보를 얼마나 오래 기억할지'를 학습으로 적응적으로 결정합니다. 이건 시간 축에서 처리해야 하는 본질적 차이 때문이에요 — 시퀀스에서는 어떤 정보는 곧장 잊어야 하고(예: 어제 날씨), 어떤 정보는 50 단계 보존해야 합니다(예: 문장 주어). 깊이 축에서는 모든 층이 비슷한 역할을 하지만, 시간 축에서는 각 시간 단계의 의미가 다르니까요. 그래서 LSTM은 '학습되는 skip', ResNet은 '고정된 skip'이라는 차이가 본질적입니다. 흥미롭게도 He 2016 후속 논문은 '깊이가 매우 깊을 때 identity가 결정적'이라며 ResNet의 단순함을 옹호했고, LSTM은 반대로 '게이팅의 적응성이 시간 축에선 필수'라고 주장한 셈이에요. 두 모델은 같은 원리에서 다른 trade-off를 선택한 형제입니다.

**Q: BPTT의 기울기 폭발은 clipping으로 풀린다고 했는데, 왜 폭발은 다루기 쉬운데 소실은 어려운가요? 대칭적인 문제 아닌가요?**

겉보기엔 대칭적이지만 정보 이론적으로는 비대칭적인 문제예요. 기울기 폭발은 '신호가 너무 커서 학습이 발산하는 것'이고, 기울기 소실은 '신호가 사라져서 학습이 멈추는 것'이에요. 그런데 결정적 차이는 — 폭발한 신호에는 정보가 남아 있지만, 사라진 신호에는 정보가 없습니다. 폭발은 norm을 잘라내는 clipping으로 적절한 스케일로 되돌릴 수 있어요. 방향 벡터 g/||g||는 보존하고 크기만 임계값으로 자르니까, 학습이 가리키는 방향 정보는 그대로 남는 거죠. 안전핀이라는 비유가 정확합니다.

소실은 정보가 이미 0으로 사라진 상태라 사후 처치로 복원할 수 없어요. 0.5의 50승이 10의 -16제곱이 됐다고 곱하기로 키워봐야 그건 0이지 정보가 아닙니다. 노이즈만 증폭될 뿐이에요. 그래서 처방이 다릅니다 — 폭발은 '계산된 후 자르기', 소실은 '애초에 사라지지 않게 구조를 바꾸기'. 구조를 바꾼다는 건 LSTM의 cell state, ResNet의 skip connection처럼 '곱셈 chain을 거치지 않는 우회로'를 만드는 거예요. 또 하나 흥미로운 비대칭은 — 폭발은 즉시 눈에 보이지만(loss가 NaN이나 inf로 튀어 학습이 멈춤), 소실은 조용히 일어납니다. 학습은 진행되는 것처럼 보이지만 멀리 있는 신호가 도달하지 않아 long-term dependency만 학습되지 않아요. 그래서 발견하기 어렵고, 때로는 '데이터가 부족한가?'로 잘못 진단되기도 합니다. 결국 소실은 본질적으로 어려운 문제이고, LSTM이 'gate를 학습으로 1에 가깝게 유지하도록 하는 것'이 그 답이었어요. 그리고 이 통찰이 ResNet, Highway Network, Transformer의 residual까지 — 깊이/시간 축 가리지 않고 모든 깊은 네트워크의 표준 부품이 된 이유입니다.

**Q: Mamba가 정말 Transformer를 대체할 수 있을까요? 2024-2026 시점의 컨센서스는 어떻게 되나요?**

결론부터 말하면 — '완전 대체'는 어렵지만, '특정 영역에서 우위'와 '하이브리드의 한 축'은 분명합니다. Mamba의 강점은 명확해요. selective state space model로 시퀀스 길이 N에 대해 메모리 O(1), 시간 O(N) — Transformer의 self-attention이 O(N²)인 것과 본질적으로 다른 확장성을 갖습니다. 1M 토큰 컨텍스트에서 Transformer는 10^12 규모의 attention 행렬이 필요한데, Mamba는 일정 메모리로 처리해요. 추론 속도도 Transformer 대비 5배 빠르고, 같은 크기 Mamba-3B가 같은 크기 Transformer를 능가하는 벤치마크도 있습니다. 발상의 핵심은 'state space model의 선형 동역학 + LSTM의 게이팅 정신을 SSM에 이식 + parallel scan으로 GPU 병렬 학습'이라는 세 가지 결합이에요.

그런데 한계도 명확합니다. RWKV-7도 28K 토큰 이후 passkey retrieval 정확도가 급락하는 게 보고됐고, Mamba도 long-context QA에서 Transformer에 밀리는 경우가 많아요. 일정 메모리의 대가는 '정보 압축'인데, 모든 정보를 잘 압축하는 게 본질적으로 어려운 문제거든요. 특히 'needle-in-haystack' 같은 정밀 검색 task에서 attention의 명시적 검색력을 RNN-like state가 따라잡기 힘듭니다. 그래서 2024-2026 컨센서스는 '하이브리드'예요. AI21 Labs의 Jamba(2024), Striped Hyena, Samba 같은 모델들이 attention 층과 SSM 층을 섞어 둘의 장점을 결합합니다. attention의 정밀 검색력 + SSM의 효율성을 같이 쓰는 거죠. 그리고 또 하나 — Transformer가 '죽었다'고 보기엔 인프라 stack이 너무 두텁습니다. Flash Attention, GQA, RoPE 같은 최적화들이 Transformer의 O(N²) 비용을 실용적으로 다룰 수 있게 만들었고, 모든 LLM provider가 Transformer 기반 인프라에 거대 투자를 했어요. Mamba가 빠르게 그 자리를 차지하긴 어렵습니다. 정리하면 — Mamba는 Transformer를 '완전 대체'하기보단 '보완'하는 방향으로 자리잡고 있고, 흥미로운 관찰은 이 모든 흐름이 'LSTM cell state의 정신이 SSM으로 부활한 것'이라는 점이에요. RNN은 죽지 않았어요.

> *LSTM 덕분에 긴 시퀀스도 학습할 수 있게 됐습니다. 그러나 인코더가 입력 전체를 hidden state 하나로 압축한다는 한계는 그대로입니다 — 그 병목을 푸는 마지막 퍼즐이 Attention입니다.*

---

# 3. Bottleneck을 풀다 — Attention

## 슬라이드 3-1: Seq2Seq의 Bottleneck — 5단어와 50단어가 같은 차원에 들어간다

- Sutskever 2014 Seq2Seq: 인코더 LSTM이 입력 문장을 읽고 마지막 hidden state h_T(컨텍스트 벡터)에 압축, 디코더 LSTM이 그것을 풀어 출력 생성 — 신경망 하나로 번역을 끝까지 학습
- 흥미로운 트릭: 입력 문장을 거꾸로 뒤집어 넣으면 BLEU가 크게 향상. 정방향이면 x_1과 y_1 사이에 T 단계가 끼지만, 뒤집으면 x_T가 y_1 옆으로 와 단기 의존이 생겨 학습 안정화
- Bottleneck 한계: 5단어 'I love you'와 50단어 복문이 같은 1000차원 벡터에 들어가야 함. 비둘기집 원리상 정보 손실 불가피 — Cho/Bahdanau 측정 결과 30단어 넘으면 BLEU 급락
- 정보 이론 관점: 1000차원 벡터에 담을 수 있는 정보량은 차원 수 × log(precision) 비트로 상한이 있음. 50단어 가능 경우의 수가 5단어보다 기하급수적으로 많은데 표현 공간은 같음
- 해결의 실마리: 인코더는 step별 h_1, h_2, ..., h_T를 모두 갖고 있다. 디코더가 이걸 모두 직접 보고, 매 출력 시점마다 어디를 얼마나 볼지 학습으로 결정한다면 — bottleneck이 사라진다

![image](/diagrams/week-5/attention-2.png)

**스피커 노트:**

> RNN과 LSTM 위에 attention이 어떻게 얹혔는지를 보겠습니다. 2014년 Sutskever 팀의 Seq2Seq에서 출발해요. 발상은 우아합니다. LSTM 두 개를 붙이는 거예요 — 인코더 LSTM이 입력 문장의 단어들을 차례로 읽고, 마지막 hidden state h_T 하나만 남깁니다. 이걸 컨텍스트 벡터라고 부르는데, 입력 문장 전체의 의미를 담은 한 개의 벡터, 말하자면 '문장의 요약본'이에요. 디코더 LSTM은 이 컨텍스트 벡터로 자기 hidden state를 초기화하고, BOS 토큰부터 시작해서 다음 토큰을 한 개씩 자기회귀적으로 예측합니다. 그러니까 신경망 하나로 번역 전체를 끝까지 학습한 거예요. SMT 시대처럼 phrase table + 언어 모델 + 정렬 + reranking 같은 모듈을 따로 두지 않고요. 4층 LSTM, 1000차원 hidden state, 1억 6천만 파라미터로 WMT'14 영-불 번역에서 BLEU 34.8을 기록했고, SMT 후보를 reranking하는 데 쓰면 36.5까지 올라갔습니다.
>
> 흥미로운 트릭 하나 짚고 갈게요. Sutskever 팀은 입력 문장을 거꾸로 뒤집어 넣으면 BLEU가 크게 향상되는 걸 발견했어요. 'I love you' → 'you love I'로 뒤집어서 인코더에 넣는 식입니다. 왜 그럴까요? 정방향으로 넣으면 첫 입력 단어 x_1과 첫 출력 단어 y_1 사이에 T만큼 LSTM 단계가 끼어 있어요. 학습 신호가 그 사이를 통과하면서 약해집니다. 그런데 뒤집어 넣으면 x_T가 y_1 바로 옆으로 와서 단기 의존이 생기고, 그 짧은 거리가 학습을 안정화시키는 거예요. 이건 사실 '인코더의 마지막 hidden state 한 개로 모든 정보를 압축한다'는 가정 자체가 위태롭다는 신호였습니다. 뒤집기로 우회한 거지 본질을 푼 게 아니에요.
>
> 본질적 한계를 정확히 짚어보겠습니다. Seq2Seq의 우아함 뒤에는 위태로운 가정 하나가 숨어 있어요 — '인코더가 입력 문장의 모든 정보를 한 개의 고정 차원 벡터 h_T에 담을 수 있다'는 가정입니다. 5단어 'I love you'와 50단어 복문이 같은 1000차원 벡터에 들어가야 해요. 정보 이론적으로 보면 50단어 문장의 가능한 경우의 수가 5단어보다 기하급수적으로 많은데 표현 공간은 같아요. 비둘기집 원리상 정보 손실이 불가피합니다. Cho 팀과 Bahdanau 팀이 직접 측정한 결과는 명확했어요. 입력 길이가 10단어 이하면 좋고, 20단어까지는 양호한데, 30단어를 넘으면 BLEU가 급락합니다. 비유 — 통역사가 30초 분량 발언을 한 번에 듣고 외워서 옮기는 상황이에요. 발언이 짧으면 가능하지만 길어질수록 처음 부분이 흐릿해지죠. 인코더의 h_T에 도달했을 때쯤 첫 단어 x_1의 정보는 이미 50번의 LSTM step을 통과하며 흐려진 거예요.

## 슬라이드 3-2: Bahdanau Attention과 Q/K/V — 도서관 검색의 보편 추상화

- Bahdanau(ICLR 2015): 디코더가 시점 i에서 출력할 때, 인코더의 모든 h_j 각각에 점수 e_ij를 매긴 뒤 softmax로 분배 α_ij. 가중합 c_i = Σ α_ij h_j가 매 시점 새로운 컨텍스트 벡터
- Soft alignment의 우아함: argmax로 위치 하나 고르면 미분 불가 — softmax로 모든 위치에 가중치 분배하면 미분 가능. 부수 효과 — 학습된 α_ij가 사람이 매긴 정렬과 일치, 명시적 supervision 없이 정렬 발견
- 결과: WMT'14 En→Fr에서 30단어 이하 26.7→28.4, 50단어 초과 17.0→27.0 — 긴 문장 격차가 결정적. bottleneck 가설이 정확히 맞아떨어짐
- Q/K/V 보편 추상화: Query(질문), Key(책 제목), Value(본문). 도서관 비유 — Q와 각 K의 점수 매기기 → softmax로 가중치 → V의 가중합. 한 책만 들고 가는 게 아니라 관련 있는 책 여러 권을 비율대로 섞어 읽는 것
- Vaswani 2017 Scaled Dot-Product: Q^T K / √d_k. 차원이 클 때 dot product 분산이 d로 커져 softmax 포화 → √d_k로 나눠 분산을 1로 되돌림. Transformer의 표준

**수식:** $$\text{Attention}(Q, K, V) = \text{softmax}\!\left(\frac{Q K^\top}{\sqrt{d_k}}\right) V$$

![image](/diagrams/week-5/attention-4.png)

**스피커 노트:**

> 여기서 해결의 실마리가 보입니다. 인코더는 사실 step별로 h_1, h_2, h_3, ..., h_T를 모두 갖고 있어요. Seq2Seq는 그중 마지막 h_T만 쓰고 나머지는 버립니다. 그러면 디코더가 이 모든 hidden state를 직접 볼 수 있다면 어떨까? 그리고 매 출력 시점마다 어떤 hidden state를 얼마나 볼지를 학습으로 결정한다면? bottleneck이 사라집니다. 이게 Bahdanau attention의 출발점이에요. Bahdanau, Cho, Bengio 팀이 ICLR 2015에서 제안한 발상은 정렬을 신경망의 일부로 끌어들이는 거였어요. SMT 시대에는 출력의 각 단어가 입력의 어느 단어에 대응하는지 — 정렬(alignment) — 을 명시적으로 학습하는 모델이 따로 있었거든요. Seq2Seq는 이걸 통째로 버리고 hidden state h_T가 알아서 처리하기를 기대했는데, 그건 너무 큰 부탁이었어요. Bahdanau는 그 정렬을 신경망 안으로 다시 들여놓는 길을 찾은 거예요.
>
> 수식 흐름을 따라가 보겠습니다. 디코더가 시점 i에서 출력을 만들 때, 인코더의 모든 hidden state h_1부터 h_T 각각이 얼마나 중요한지를 점수 e_ij로 계산합니다. 점수 함수는 e_ij = v^T tanh(W_1 s_{i-1} + W_2 h_j) — 작은 2층 MLP예요. 풀어 읽으면 '디코더가 지금 내 상태 s_{i-1}를 보면, 인코더의 j번째 위치는 얼마나 관련 있어?'라고 묻고, 신경망이 점수로 답하는 구조입니다. 그리고 가장 단순한 발상은 '점수가 가장 높은 위치 하나(argmax)만 고르자'인데, argmax는 미분 불가능이라 역전파가 안 흘러요. 우아한 해결은 softmax입니다 — 점수들을 0에서 1 사이의 확률로, 합이 1이 되게 변환해서 모든 위치에 가중치를 분배하는 거예요. α_ij = exp(e_ij) / Σ exp(e_ik). 이게 soft alignment입니다. 마지막으로 컨텍스트 벡터 c_i = Σ α_ij × h_j — 가중합으로 인코더 정보를 모아요. 매 시점 i마다 새로운 c_i가 만들어진다는 점이 결정적이에요. Seq2Seq에서 모든 시점이 같은 h_T를 쓰던 것과 결정적으로 다릅니다. 출력 한 단어를 만들 때마다 입력의 다른 부분을 들춰본다고 보면 됩니다.
>
> 결과는 충격적이었습니다. WMT'14 영-불 번역에서 30단어 이하면 RNN encoder-decoder 26.7, RNNsearch(Bahdanau attention) 28.4 — 격차가 작아요. 그런데 50단어 초과면 26.7이 17.0으로 무너지는데 RNNsearch는 27.0을 유지합니다. 핵심은 단순히 점수가 올랐다는 게 아니라 — 긴 문장에서 격차가 커진다는 거예요. bottleneck 가설이 정확히 맞아떨어졌고 attention이 그것을 해소한 거죠. 더 인상적인 부수 효과 — 학습된 α_ij 행렬을 시각화하면 사람이 매긴 정렬과 일치합니다. 영어 'European Economic Area'가 프랑스어 'zone économique européenne'으로 어순이 뒤집혀도 attention이 정확한 단어쌍을 연결해요. 신경망이 명시적 supervision 없이 정렬을 발견한다는 점이 이론적으로도 인상적이었습니다.
>
> Bahdanau에서 한 단계 더 나아가서, 모든 attention의 보편 형식을 보겠습니다. Luong이 2015년에 score 함수를 단순화한 변형(dot, general, concat)을 제안했고, Vaswani 팀이 2017년 Transformer에서 마지막 정리를 했어요 — Attention(Q, K, V) = softmax(Q K^T / √d_k) V. 한 줄에 세 가지가 있어요. Q는 Query — 지금 내가 무엇을 찾고 있나(Bahdanau에서 디코더 상태). K는 Key — 각 후보가 자신을 어떻게 광고하나(인코더 상태). V는 Value — 각 후보가 실제 담고 있는 정보(역시 인코더 상태). 가장 유명한 직관은 도서관 비유예요 — Query는 내 머릿속 질문 '머신러닝에 대해 알고 싶어', Key는 각 책의 제목·색인 카드, Value는 책 안의 실제 본문. 검색 절차는 (1) Query와 각 Key의 점수 매기기, (2) softmax로 가중치 정규화, (3) 가중치만큼 Value 섞어 답 만들기. 한 책만 골라 들고 가는 게 아니라 관련 있는 책 여러 권을 비율대로 섞어 읽는 셈이에요.
>
> 마지막 두 가지 디테일과 현대 트렌드를 짚을게요. 먼저 √d_k의 의미. Luong dot의 분산을 분석하면, Q와 K의 각 성분이 평균 0, 분산 1이라 가정할 때 Var(Q^T K) = d예요 — 차원 d가 커질수록 분산이 비례해서 커집니다. 이게 왜 문제냐면 softmax는 입력값 차이를 지수함수로 증폭해요. 점수 값이 크면 한 항이 1에 가깝고 나머지는 0에 가까워져서 softmax가 포화됩니다. 기울기가 사라지고 학습이 멈춰요. Vaswani 팀의 해결은 dot 결과를 √d_k로 나누는 것 — 분산을 d에서 1로 되돌립니다. 이게 scaled dot-product attention이고 Transformer의 표준이 된 이유예요. 그리고 현대 트렌드 — Self-attention의 본질적 비용은 시퀀스 길이 N에 대해 O(N²)입니다. 100만 토큰이면 10^12 규모로 메모리만으로도 불가능해요. 2022년 Tri Dao의 Flash Attention이 발상의 전환을 가져왔어요. 진짜 병목은 행렬 연산이 아니라 GPU의 HBM↔SRAM 메모리 IO라는 통찰입니다 — 책상(SRAM, 좁지만 빠름)과 서가(HBM, 넓지만 느림) 비유로 — 책을 매번 서가에 가서 가져오지 않고 책상 위에서 처리하자는 거죠. Tiling, online softmax, recomputation 세 가지 트릭으로 BERT-large 학습 15% 빨라지고 GPT-2 3배 빨라졌어요. 그것도 exact attention — 근사가 아니라 같은 결과를 더 빠르게. Flash Attention 3는 H100 새 하드웨어로 1.2 PFLOPs/s까지 도달했고, MQA/GQA가 KV cache를 압축하고, sliding window가 지역 attention을 도입하고 — 이 조합이 100만 토큰 컨텍스트를 가능하게 만들었습니다. Bahdanau가 던진 질문 '디코더는 어디를 봐야 하는가?'에 답이 '학습으로 결정한다'였고, 그 단순한 답이 지난 10년의 AI 혁명을 만든 거예요.

### Q&A

**Q: Bahdanau의 alignment를 왜 'soft'라고 부르나요? hard alignment와 비교해 trade-off는 무엇인가요?**

'soft'라는 이름은 '한 위치를 결정적으로 고르지 않고 모든 위치에 부드러운 가중치를 분배한다'는 의미예요. Hard alignment는 매 출력 시점에 입력 위치 하나(j*)를 골라 그 hidden state h_{j*}만 쓰는 방식입니다 — argmax j score(s, h_j). 이건 SMT 시대의 IBM Models나 HMM alignment처럼 명시적이고 직관적인데, 결정적 단점이 있어요 — argmax가 미분 불가능합니다. 역전파로 학습할 때 미세한 점수 변화가 어떤 위치를 고르냐에 영향을 주지만, argmax는 출력에 반영이 안 돼요. 그래서 강화학습이나 REINFORCE 같은 우회 학습이 필요한데, 분산이 크고 학습이 불안정합니다.

Soft alignment는 softmax로 0~1 사이 가중치를 모든 위치에 분배해서 c_i = Σ α_ij h_j의 가중합을 쓰는 거예요. softmax가 미분 가능하니 일반 역전파로 자연스럽게 학습돼요. Trade-off도 명확합니다 — soft는 모든 인코더 hidden state에 attention을 계산해야 하므로 계산량 O(T_x × T_y)예요. 입력 1000단어, 출력 1000단어면 100만 번의 점수 계산. 매우 긴 시퀀스에서는 부담입니다. Hard는 위치 하나만 보면 되니 O(T_y)로 훨씬 가볍지만 학습이 어려워요. 흥미로운 절충은 Luong의 'local attention'과 Mistral의 'sliding window'예요. local attention은 매 시점 윈도우 안의 위치들에만 soft attention을 적용 — soft의 미분 가능성과 hard의 효율성을 절반씩 섞었습니다. 또 한 가지 — hard attention이 부활한 영역도 있어요. RL의 attention-as-policy, image captioning에서 명시적 visual focus를 학습하는 모델들. 그러나 NLP 메인스트림에서는 soft alignment가 표준이 됐고, 그게 Transformer의 self-attention으로 직접 이어집니다. 'soft'라는 이름은 단순히 부드럽다는 뜻이 아니라 — 미분 가능성을 통해 attention을 신경망의 1급 시민으로 끌어들였다는 역사적 의미를 담고 있어요.

**Q: Scaled dot-product attention의 √d_k가 없으면 정확히 무슨 일이 일어나나요? 왜 √d_k이지 d_k나 다른 값이 아닌가요?**

√d_k가 없을 때 일어나는 일을 분산 분석으로 정확히 풀 수 있어요. Q와 K의 각 성분이 독립이고 평균 0, 분산 1이라 가정합시다. dot product Q^T K = Σ_{k=1}^{d} Q_k × K_k. 독립성 가정 하에서 Var(Q_k × K_k) = E[Q_k²]×E[K_k²] = 1×1 = 1이고, d개 합이니 Var(Q^T K) = d가 됩니다. 즉 차원 d가 커질수록 dot product 값의 분산이 비례해서 커지고, 표준편차로는 √d로 커져요. 차원이 64면 표준편차 8, 512면 약 22.6이 되는 거예요.

이게 왜 문제냐면 softmax의 거동에 있어요. softmax(x_1, ..., x_n)에서 가장 큰 x_i가 다른 값들보다 충분히 크면 — 보통 표준편차가 5 이상이면 — 해당 항이 거의 1, 나머지는 거의 0이 됩니다. 즉 softmax가 포화돼요. 포화된 softmax는 ∂softmax/∂input이 거의 0이라 기울기가 흐르지 않습니다. 학습이 멈춰요. 차원이 커질수록 이 포화가 심해지고 — Transformer가 d_k = 64인데 d=512(8 heads)면 이 효과가 분명히 보입니다. 해결은 dot product를 √d_k로 나누는 거예요 — Var(Q^T K / √d_k) = d/d = 1로 되돌아가서 분산이 차원에 무관하게 됩니다. 다른 값을 쓰면 어떨까? d_k로 나누면 분산이 1/d로 너무 작아져서 score 차이가 사라지고 attention이 거의 균등 분포가 됩니다 — 학습할 신호가 없어져요. d_k의 다른 거듭제곱(예: d_k^(0.3))을 써도 분산이 d 의존적이라 차원 일반화가 안 되고요. √d_k는 정확히 분산을 1로 되돌리는 유일한 정규화 인자예요. 흥미로운 후속 — Vaswani 논문 이후 'temperature scaling'으로 일반화한 변형들도 있어요. softmax(x/T)의 T로 나누는 게 그건데, attention에서 T = √d_k가 표준이 된 거예요. 그리고 또 하나 — 이 분석은 Q와 K가 서로 독립이고 평균 0, 분산 1일 때라는 가정에 의존합니다. 실제 학습된 모델에서는 이 가정이 정확히 맞지 않을 수 있고, 어떤 후속 연구는 'd_k가 매우 크면 √d_k로도 부족하다'는 지적도 있어요. 그러나 표준 Transformer 설정에서는 √d_k가 충분히 잘 작동해서 사실상 표준이 됐습니다.

**Q: Flash Attention은 정확한 결과를 내나요, 근사인가요? Linformer/Performer 같은 근사 attention과 어떻게 다른가요?**

Flash Attention은 exact attention이에요 — 즉 표준 attention과 정확히 같은 출력을 더 빠르게 계산합니다. 근사가 아니라는 점이 결정적입니다. Linformer, Performer, Reformer 같은 근사 방법들은 attention 연산 자체를 다른 형태로 바꿉니다. Linformer는 K, V를 작은 차원 k로 projection해서 O(nk)로 줄이고, Performer는 softmax(QK^T)를 random feature kernel로 근사해 O(n)으로 줄여요. 시간 복잡도는 좋아지지만 출력이 표준 attention과 약간 다른 근사 결과예요. task에 따라 정확도 손실이 있고, 그래서 LLM 메인스트림은 채택하지 않았습니다.

Flash Attention의 핵심 통찰은 '진짜 병목은 행렬 연산이 아니라 GPU 메모리 IO'라는 거예요. GPU에는 두 가지 메모리 계층이 있습니다 — HBM(고대역폭 메모리, 80GB, ~3TB/s)과 SRAM(on-chip, 256KB/SM, ~19TB/s). 표준 attention은 Q, K, V를 HBM에서 읽고, QK^T를 계산해 HBM에 저장하고, softmax 위해 다시 읽고, V와 곱해서 또 HBM에 쓰는데 — HBM 왕복이 SRAM 대비 6~7배 느립니다. 책상(SRAM, 좁지만 빠름)에서 보지 않고 매번 도서관 서가(HBM, 넓지만 느림)에 가서 다시 꺼내오는 셈이에요. Flash Attention은 세 가지 트릭으로 이걸 해결합니다. 첫째 Tiling — Q, K, V를 작은 블록으로 나눠 SRAM에 올림. 둘째 Online softmax — softmax를 블록 단위로 streaming 계산해서 전체 n×n 행렬을 만들지 않음. 셋째 Recomputation — 역전파 시 attention 행렬이 없으면 블록을 다시 계산. 결과는 BERT-large 학습 15% 빨라짐, GPT-2 3배 빨라짐, HBM 접근 9배 감소 — 그것도 exact attention입니다. Flash Attention 2(2023)는 병렬화 패턴을 개선했고, Flash Attention 3(2024)는 H100의 WGMMA·TMA 같은 새 하드웨어 기능을 활용해서 FP16에서 1.5~2배, FP8에서 1.2 PFLOPs/s까지 도달해요. 핵심 트릭은 matmul과 softmax의 exp를 interleave해서 동시 실행 — Tensor Core가 행렬곱을 도는 동안 special function unit이 exp를 계산하는 거예요. 정리하면 — Flash Attention은 '같은 결과를 더 영리하게 계산한다'는 알고리즘 최적화이고, 근사 attention과는 본질적으로 다른 카테고리입니다. 그래서 정확도 손실 없이 채택할 수 있어 모든 주요 LLM(GPT-4, Claude, Gemini, LLaMA)이 Flash Attention을 표준으로 쓰고 있어요.

---

## Closing (100초)

오늘 5주차를 정리하겠습니다. 큰 그림은 'NLP 기초 & Attention'이라는 이름 그대로, 텍스트라는 비정형 데이터를 신경망이 다룰 수 있게 하는 표현의 진화를 따라간 주였습니다.

1. **텍스트 임베딩** — '단어를 의미 있는 숫자 벡터로 바꾸는 길'이었어요. 1주차에서 배운 원-핫 인코딩이 5만 차원 sparse 벡터에 의미를 못 담고 모든 단어 쌍의 코사인 유사도가 0이라는 한계에서 출발해, Firth의 분산 가설을 신경망으로 구현한 Mikolov 2013 Word2Vec이 'v_king − v_man + v_woman ≈ v_queen' 같은 의미 산술이 가능한 dense 벡터를 만들었습니다. 정적 임베딩의 다의어 한계는 BERT의 contextual embedding으로 풀렸고, 2024-2026 표준은 Sentence-BERT 인프라 위에 올라간 OpenAI text-embedding-3, BGE-M3, Matryoshka, RAG Hybrid Search예요.
2. **RNN과 LSTM** — '시퀀스를 처리하는 시간 축의 신경망'이었습니다. 시간 축 가중치 공유와 은닉 상태로 가변 길이를 다루는 데 성공했지만, BPTT의 곱셈 chain이 50 단어 떨어진 정보의 학습 신호를 사라지게 하는 본질적 한계를 가졌어요. 1997년 Hochreiter·Schmidhuber의 LSTM이 cell state라는 컨베이어 벨트와 3개 gate로 그 한계를 풀었는데, 핵심 식 C_t = f_t ⊙ C_{t-1} + i_t ⊙ Ĉ_t는 4주차 ResNet의 H(x) = F(x) + x와 정확히 같은 원리예요 — 곱셈 chain을 덧셈 chain으로 바꿔 기울기를 살린다는 통찰이 시간 축에 적용된 겁니다.
3. **Attention** — 'RNN의 마지막 병목을 푼 다리'였습니다. Sutskever 2014 Seq2Seq의 인코더 한 벡터 압축이 30단어 넘으면 BLEU 급락을 만들었고, Bahdanau 2015가 디코더의 매 시점에 인코더의 모든 hidden state를 직접 보면서 어디를 얼마나 볼지 학습으로 결정하는 soft alignment를 발견했어요. Q/K/V 도서관 검색 추상화와 Vaswani 2017의 √d_k 스케일링이 Transformer의 표준 부품을 완성했고, 2024-2026 Flash Attention·MQA/GQA·sliding window 조합이 100만 토큰 컨텍스트를 가능하게 만들었습니다.

세 토픽이 '단어를 dense 벡터로 → 시퀀스를 시간 축에서 처리 → 인코더 병목을 attention으로 해소'라는 한 줄기로 묶이는 게 보이실 겁니다. 그리고 이게 다음 주 Transformer로 직접 이어집니다.

**핵심 키워드:** 임베딩 (Word2Vec → Contextual) · LSTM Cell State · Attention Soft Alignment

### Next Week → Week 6: Transformer

다음 주는 'Attention is all you need' — 즉 RNN을 완전히 빼고 attention만으로 동작하는 Transformer를 다룹니다. 오늘 본 Bahdanau Attention의 Q/K/V 추상화가 Self-Attention으로 진화하고, 4주차에서 배운 Residual Connection이 각 서브레이어마다 다시 등장합니다 — LayerNorm(x + Sublayer(x)) 구조로요. 그리고 5주차의 Sentence-BERT가 Transformer 인코더의 직접적 응용이고, ChatGPT·Claude는 Transformer 디코더의 직계 후손이에요. 오늘이 그 직접적 전사(前史)입니다. 이미지에서 텍스트로 도메인이 바뀐 것 같았지만, 깊은 네트워크의 학습 가능성을 보장하는 핵심 부품(skip/residual)과 정보를 어디에서 가져올지 결정하는 메커니즘(attention)은 도메인을 가리지 않는 보편 문법으로 자리잡고 있습니다.

- **w6-transformer** — Attention is all you need
- **w6-ffn-residual** — FFN과 Residual Connection의 역할
- **w6-bert-gpt** — BERT(인코더)와 GPT(디코더)의 분기
