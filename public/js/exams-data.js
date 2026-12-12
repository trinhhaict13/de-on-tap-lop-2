// Dữ liệu đầy đủ 3 bộ đề Tiếng Anh Lớp 2 (Global Success) + Phần luyện nói (Speaking)
// Đối chiếu chính xác 100% với file Đề và Key gốc trong thư mục Docs

window.EXAMS_DATA = [
  {
    id: 'de-1',
    slug: 'de-1',
    shortTitle: 'Đề Ôn Thi Số 1',
    title: 'ĐỀ THI THỬ HỌC KỲ 1 – ĐỀ SỐ 1',
    subtitle: 'Tiếng Anh Lớp 2 (Global Success) • 16 câu tính điểm + 4 câu mẫu',
    badge: '📘 Đề số 1',
    color: '#2563eb',
    totalScored: 16,
    audios: [
      {
        id: 'de1-a1',
        partLabel: '🎧 Bài Nghe 1 (Câu 1)',
        title: 'Question 1: Listen and tick',
        src: 'assets/audio/de1-q1-v2.mp3',
        sectionId: 'de1-q1'
      },
      {
        id: 'de1-a2',
        partLabel: '🎧 Bài Nghe 2 (Câu 2)',
        title: 'Question 2: Listen and number',
        src: 'assets/audio/de1-q2-v2.mp3',
        sectionId: 'de1-q2'
      }
    ],
    sections: [
      {
        id: 'de1-q1',
        partBadge: 'Question 1 • Listening (4 câu)',
        title: 'Listen and tick (✓). There is one example.',
        viHint: 'Con bấm nghe Bài Nghe 1 rồi tích chọn viên kẹo chứa chữ cái nghe được nhé!',
        audioId: 'de1-a1',
        type: 'candy_choice',
        items: [
          {
            id: 'de1_q1_ex',
            numLabel: '1',
            isExample: true,
            answer: 'Q',
            speakText: 'Letter Q',
            options: [
              { value: 'Q', label: 'Q', color: '#0ea5e9' },
              { value: 'X', label: 'X', color: '#16a34a' }
            ]
          },
          {
            id: 'de1_q1_1',
            numLabel: '2',
            answer: 'K',
            speakText: 'Letter K',
            options: [
              { value: 'K', label: 'K', color: '#f59e0b' },
              { value: 'P', label: 'P', color: '#eab308' }
            ]
          },
          {
            id: 'de1_q1_2',
            numLabel: '3',
            answer: 'R',
            speakText: 'Letter R',
            options: [
              { value: 'V', label: 'V', color: '#eab308' },
              { value: 'R', label: 'R', color: '#0ea5e9' }
            ]
          },
          {
            id: 'de1_q1_3',
            numLabel: '4',
            answer: 'Q',
            speakText: 'Letter Q',
            options: [
              { value: 'N', label: 'N', color: '#16a34a' },
              { value: 'Q', label: 'Q', color: '#f59e0b' }
            ]
          },
          {
            id: 'de1_q1_4',
            numLabel: '5',
            answer: 'J',
            speakText: 'Letter J',
            options: [
              { value: 'J', label: 'J', color: '#eab308' },
              { value: 'P', label: 'P', color: '#0ea5e9' }
            ]
          }
        ]
      },
      {
        id: 'de1-q2',
        partBadge: 'Question 2 • Listening (4 câu)',
        title: 'Listen and number the pictures. There is one example.',
        viHint: 'Con bấm nghe Bài Nghe 2 và chọn số thứ tự (2, 3, 4, 5) cho từng bức tranh. Câu mẫu c đã điền sẵn số 1.',
        audioId: 'de1-a2',
        type: 'listen_number',
        numberChoices: ['2', '3', '4', '5'],
        items: [
          {
            id: 'de1_q2_a',
            label: 'a',
            image: 'assets/images/kitten.png',
            answer: '3',
            speakText: 'kitten'
          },
          {
            id: 'de1_q2_b',
            label: 'b',
            image: 'assets/images/van_yellow.png',
            answer: '5',
            speakText: 'van'
          },
          {
            id: 'de1_q2_c',
            label: 'c',
            image: 'assets/images/kite.png',
            isExample: true,
            answer: '1',
            speakText: 'kite'
          },
          {
            id: 'de1_q2_d',
            label: 'd',
            image: 'assets/images/rainbow.png',
            answer: '4',
            speakText: 'rainbow'
          },
          {
            id: 'de1_q2_e',
            label: 'e',
            image: 'assets/images/pizza.png',
            answer: '2',
            speakText: 'pizza'
          }
        ]
      },
      {
        id: 'de1-q3',
        partBadge: 'Question 3 • Reading (4 câu)',
        title: 'Look and read. Put a tick (✓) in the box.',
        viHint: 'Con đọc câu tiếng Anh rồi chạm vào bức tranh đúng (a, b hoặc c) nhé! (Phần này không cần nghe băng).',
        type: 'read_tick_pic',
        items: [
          {
            id: 'de1_q3_ex',
            numLabel: '1',
            isExample: true,
            prompt: 'The popcorn is yummy.',
            speakText: 'The popcorn is yummy.',
            answer: 'b',
            options: [
              { value: 'a', image: 'assets/images/pasta.png', alt: 'pasta' },
              { value: 'b', image: 'assets/images/popcorn.png', alt: 'popcorn' },
              { value: 'c', image: 'assets/images/pizza.png', alt: 'pizza' }
            ]
          },
          {
            id: 'de1_q3_1',
            numLabel: '2',
            prompt: 'I can see the sail.',
            speakText: 'I can see the sail.',
            answer: 'a',
            options: [
              { value: 'a', image: 'assets/images/sail.png', alt: 'sail' },
              { value: 'b', image: 'assets/images/rainbow.png', alt: 'rainbow' },
              { value: 'c', image: 'assets/images/jelly.png', alt: 'jelly' }
            ]
          },
          {
            id: 'de1_q3_2',
            numLabel: '3',
            prompt: 'Is there a fox? Yes, there is.',
            speakText: 'Is there a fox? Yes, there is.',
            answer: 'c',
            options: [
              { value: 'a', image: 'assets/images/box_brown.png', alt: 'box' },
              { value: 'b', image: 'assets/images/ox.png', alt: 'ox' },
              { value: 'c', image: 'assets/images/fox.png', alt: 'fox' }
            ]
          },
          {
            id: 'de1_q3_3',
            numLabel: '4',
            prompt: 'Pass me the juice.',
            speakText: 'Pass me the juice.',
            answer: 'b',
            options: [
              { value: 'a', image: 'assets/images/volleyball.png', alt: 'volleyball' },
              { value: 'b', image: 'assets/images/juice.png', alt: 'juice' },
              { value: 'c', image: 'assets/images/jam.png', alt: 'jam' }
            ]
          },
          {
            id: 'de1_q3_4',
            numLabel: '5',
            prompt: 'Can you draw a van? Yes, I can.',
            speakText: 'Can you draw a van? Yes, I can.',
            answer: 'c',
            options: [
              { value: 'a', image: 'assets/images/sea_island.png', alt: 'sea' },
              { value: 'b', image: 'assets/images/village.png', alt: 'village' },
              { value: 'c', image: 'assets/images/van_yellow.png', alt: 'van' }
            ]
          }
        ]
      },
      {
        id: 'de1-q4',
        partBadge: 'Question 4 • Writing (4 câu)',
        title: 'Look at the pictures. Look at the words. Put them in order.',
        viHint: 'Con chạm lần lượt vào các thẻ từ màu sắc để xếp thành câu đúng nhé! Bấm vào từ đã chọn nếu muốn bỏ ra.',
        type: 'reorder_words',
        items: [
          {
            id: 'de1_q4_ex',
            numLabel: 'Ví dụ',
            isExample: true,
            image: 'assets/images/pizza.png',
            tokens: ['pizza', 'I', '.', 'like'],
            correctOrder: ['I', 'like', 'pizza', '.'],
            displayAnswer: 'I like pizza.',
            speakText: 'I like pizza.'
          },
          {
            id: 'de1_q4_1',
            numLabel: '1',
            image: 'assets/images/boy_bike.png',
            tokens: ['riding', 'bike.', 'a', "He's"],
            correctOrder: ["He's", 'riding', 'a', 'bike.'],
            displayAnswer: "He's riding a bike.",
            speakText: "He's riding a bike."
          },
          {
            id: 'de1_q4_2',
            numLabel: '2',
            image: 'assets/images/village.png',
            tokens: ['draw', 'Can', 'a village?', 'you'],
            correctOrder: ['Can', 'you', 'draw', 'a village?'],
            displayAnswer: 'Can you draw a village?',
            speakText: 'Can you draw a village?'
          },
          {
            id: 'de1_q4_3',
            numLabel: '3',
            image: 'assets/images/question.png',
            tokens: ['a', 'answering', 'question.', "She's"],
            correctOrder: ["She's", 'answering', 'a', 'question.'],
            displayAnswer: "She's answering a question.",
            speakText: "She's answering a question."
          },
          {
            id: 'de1_q4_4',
            numLabel: '4',
            image: 'assets/images/jam.png',
            extraNote: 'Gợi ý: Sắp xếp 2 câu hội thoại (Câu nhờ đưa lọ mứt trước → Câu đáp lại sau)',
            tokens: ['you are.', 'Pass me', 'Here', 'the jam.'],
            correctOrder: ['Pass me', 'the jam.', 'Here', 'you are.'],
            displayAnswer: 'Pass me the jam. Here you are.',
            speakText: 'Pass me the jam. Here you are.'
          }
        ]
      }
    ]
  },

  {
    id: 'de-2',
    slug: 'de-2',
    shortTitle: 'Đề Ôn Thi Số 2',
    title: 'END-OF-TERM TEST 1 – ĐỀ ÔN THI SỐ 2',
    subtitle: 'Tiếng Anh Lớp 2 (BGD Hoàng Văn Vân) • 16 câu tính điểm + 4 câu mẫu',
    badge: '📗 Đề số 2',
    color: '#059669',
    totalScored: 16,
    audios: [
      {
        id: 'de2-a1',
        partLabel: '🎧 Bài Nghe 1 (Câu 1)',
        title: 'Question 1: Listen and tick (✓) or cross (✗)',
        src: 'assets/audio/de2-q1-v2.mp3',
        sectionId: 'de2-q1'
      },
      {
        id: 'de2-a2',
        partLabel: '🎧 Bài Nghe 2 (Câu 2)',
        title: 'Question 2: Listen and number',
        src: 'assets/audio/de2-q2-v2.mp3',
        sectionId: 'de2-q2'
      }
    ],
    sections: [
      {
        id: 'de2-q1',
        partBadge: 'Question 1 • Listening (4 câu)',
        title: 'Listen and put a tick (✓) or a cross (✗) in the box. There is one example.',
        viHint: 'Con nghe Bài Nghe 1 xem băng đọc có đúng với bức tranh không: Đúng chọn ✓, Sai chọn ✗ nhé!',
        audioId: 'de2-a1',
        type: 'tick_cross',
        items: [
          {
            id: 'de2_q1_ex',
            numLabel: '1',
            isExample: true,
            image: 'assets/images/pasta.png',
            answer: 'v',
            speakText: 'pasta'
          },
          {
            id: 'de2_q1_1',
            numLabel: '2',
            image: 'assets/images/kite.png',
            answer: 'x',
            speakText: 'kite'
          },
          {
            id: 'de2_q1_2',
            numLabel: '3',
            image: 'assets/images/sail.png',
            answer: 'v',
            speakText: 'sail'
          },
          {
            id: 'de2_q1_3',
            numLabel: '4',
            image: 'assets/images/road_winding.png',
            answer: 'v',
            speakText: 'road'
          },
          {
            id: 'de2_q1_4',
            numLabel: '5',
            image: 'assets/images/question.png',
            answer: 'x',
            speakText: 'question'
          }
        ]
      },
      {
        id: 'de2-q2',
        partBadge: 'Question 2 • Listening (4 câu)',
        title: 'Listen and number. There is one example.',
        viHint: 'Con bấm nghe Bài Nghe 2 rồi chọn số thứ tự (2, 3, 4, 5) cho các tranh. Tranh c đã làm mẫu số 1.',
        audioId: 'de2-a2',
        type: 'listen_number',
        numberChoices: ['2', '3', '4', '5'],
        items: [
          {
            id: 'de2_q2_a',
            label: 'a',
            image: 'assets/images/jam.png',
            answer: '2',
            speakText: 'jam'
          },
          {
            id: 'de2_q2_b',
            label: 'b',
            image: 'assets/images/quiz_board.png',
            answer: '4',
            speakText: 'quiz'
          },
          {
            id: 'de2_q2_c',
            label: 'c',
            image: 'assets/images/van_yellow.png',
            isExample: true,
            answer: '1',
            speakText: 'van'
          },
          {
            id: 'de2_q2_d',
            label: 'd',
            image: 'assets/images/river_sun.png',
            answer: '5',
            speakText: 'river'
          },
          {
            id: 'de2_q2_e',
            label: 'e',
            image: 'assets/images/ox.png',
            answer: '3',
            speakText: 'ox'
          }
        ]
      },
      {
        id: 'de2-q3',
        partBadge: 'Question 3 • Reading (4 câu)',
        title: 'Look and read. Put a tick (✓) in the box. There is one example.',
        viHint: 'Con đọc câu rồi chọn bức tranh đúng (a, b hoặc c) nhé!',
        type: 'read_tick_pic',
        items: [
          {
            id: 'de2_q3_ex',
            numLabel: '1',
            isExample: true,
            prompt: "He's flying a kite.",
            speakText: "He's flying a kite.",
            answer: 'b',
            options: [
              { value: 'a', image: 'assets/images/bike_pink.png', alt: 'bike' },
              { value: 'b', image: 'assets/images/kite.png', alt: 'kite' },
              { value: 'c', image: 'assets/images/kitten.png', alt: 'kitten' }
            ]
          },
          {
            id: 'de2_q3_1',
            numLabel: '2',
            prompt: 'The pizza is yummy.',
            speakText: 'The pizza is yummy.',
            answer: 'a',
            options: [
              { value: 'a', image: 'assets/images/pizza.png', alt: 'pizza' },
              { value: 'b', image: 'assets/images/jam.png', alt: 'jam' },
              { value: 'c', image: 'assets/images/jelly.png', alt: 'jelly' }
            ]
          },
          {
            id: 'de2_q3_2',
            numLabel: '3',
            prompt: "Let's look at the sand.",
            speakText: "Let's look at the sand.",
            answer: 'c',
            options: [
              { value: 'a', image: 'assets/images/sea_island.png', alt: 'sea' },
              { value: 'b', image: 'assets/images/road_straight.png', alt: 'road' },
              { value: 'c', image: 'assets/images/sand.png', alt: 'sand' }
            ]
          },
          {
            id: 'de2_q3_3',
            numLabel: '4',
            prompt: "What is she doing? She's coloring a square.",
            speakText: "What is she doing? She's coloring a square.",
            answer: 'b',
            options: [
              { value: 'a', image: 'assets/images/question.png', alt: 'question' },
              { value: 'b', image: 'assets/images/square_pink.png', alt: 'square' },
              { value: 'c', image: 'assets/images/ox.png', alt: 'ox' }
            ]
          },
          {
            id: 'de2_q3_4',
            numLabel: '5',
            prompt: 'Can you draw a volleyball? Yes, I can.',
            speakText: 'Can you draw a volleyball? Yes, I can.',
            answer: 'c',
            options: [
              { value: 'a', image: 'assets/images/river_sun.png', alt: 'river' },
              { value: 'b', image: 'assets/images/juice.png', alt: 'juice' },
              { value: 'c', image: 'assets/images/volleyball.png', alt: 'volleyball' }
            ]
          }
        ]
      },
      {
        id: 'de2-q4',
        partBadge: 'Question 4 • Writing (4 câu)',
        title: 'Look at the pictures. Write the words. There is one example.',
        viHint: 'Con nhìn tranh và điền từ tiếng Anh còn thiếu vào ô trống (có thể gõ phím hoặc bấm chữ cái bên dưới, không lo lỗi dấu Tiếng Việt!).',
        type: 'write_word',
        items: [
          {
            id: 'de2_q4_ex',
            numLabel: 'Ví dụ',
            isExample: true,
            image: 'assets/images/juice.png',
            lineA: 'A. Pass me the ',
            blankAfterLineA: '.',
            lineB: 'B. Here you are.',
            targetOnLine: 'A',
            answer: 'juice',
            speakText: 'Pass me the juice. Here you are.'
          },
          {
            id: 'de2_q4_1',
            numLabel: '1',
            image: 'assets/images/question.png',
            lineA: "A. What's he doing?",
            lineB: "B. He's answering a ",
            blankAfterLineB: '.',
            targetOnLine: 'B',
            answer: 'question',
            speakText: "What's he doing? He's answering a question."
          },
          {
            id: 'de2_q4_2',
            numLabel: '2',
            image: 'assets/images/box_brown.png',
            lineA: 'A. Is there a ',
            blankAfterLineA: ' ?',
            lineB: 'B. Yes, there is.',
            targetOnLine: 'A',
            answer: 'box',
            speakText: 'Is there a box? Yes, there is.'
          },
          {
            id: 'de2_q4_3',
            numLabel: '3',
            image: 'assets/images/pasta.png',
            lineA: 'I like ',
            blankAfterLineA: '.',
            targetOnLine: 'A',
            answer: 'pasta',
            speakText: 'I like pasta.'
          },
          {
            id: 'de2_q4_4',
            numLabel: '4',
            image: 'assets/images/rainbow.png',
            lineA: 'I can see a ',
            blankAfterLineA: '.',
            targetOnLine: 'A',
            answer: 'rainbow',
            speakText: 'I can see a rainbow.'
          }
        ]
      }
    ]
  },

  {
    id: 'de-hk1',
    slug: 'de-hk1',
    shortTitle: 'Đề Ôn Tập HK1',
    title: 'SAMPLE FIRST SEMESTER TEST – KHỐI 2',
    subtitle: 'Đề mẫu Học Kỳ 1 Tiếng Anh Lớp 2 (Global Success) • 16 câu tính điểm + 4 câu mẫu',
    badge: '📙 Đề mẫu HK1',
    color: '#d97706',
    totalScored: 16,
    audios: [
      {
        id: 'hk1-a1',
        partLabel: '🎧 Bài Nghe A.1',
        title: 'Part A.1: Listen and circle the correct letter',
        src: 'assets/audio/hk1-ex1-v2.mp3',
        sectionId: 'hk1-a1-sec'
      },
      {
        id: 'hk1-a2',
        partLabel: '🎧 Bài Nghe A.2',
        title: 'Part A.2: Listen and number (0–4)',
        src: 'assets/audio/hk1-ex2-v2.mp3',
        sectionId: 'hk1-a2-sec'
      }
    ],
    sections: [
      {
        id: 'hk1-a1-sec',
        partBadge: 'Part A.1 • Listening (4 câu)',
        title: 'Nghe và khoanh tròn chữ cái đúng / Listen and circle the correct letter.',
        viHint: 'Con bấm nghe Bài Nghe A.1 rồi chạm khoanh tròn chữ cái đầu đúng với từ nghe được nhé!',
        audioId: 'hk1-a1',
        type: 'letter_circle',
        items: [
          {
            id: 'hk1_a1_ex',
            numLabel: '0',
            isExample: true,
            image: 'assets/images/kite.png',
            options: ['A', 'B', 'K'],
            answer: 'K',
            speakText: 'K, kite'
          },
          {
            id: 'hk1_a1_1',
            numLabel: '1',
            image: 'assets/images/sand.png',
            options: ['S', 'P', 'F'],
            answer: 'S',
            speakText: 'S, sand'
          },
          {
            id: 'hk1_a1_2',
            numLabel: '2',
            image: 'assets/images/juice.png',
            options: ['J', 'G', 'Q'],
            answer: 'J',
            speakText: 'J, juice'
          },
          {
            id: 'hk1_a1_3',
            numLabel: '3',
            image: 'assets/images/rainbow.png',
            options: ['H', 'P', 'R'],
            answer: 'R',
            speakText: 'R, rainbow'
          },
          {
            id: 'hk1_a1_4',
            numLabel: '4',
            image: 'assets/images/quiz_board.png',
            options: ['G', 'Q', 'S'],
            answer: 'Q',
            speakText: 'Q, quiz'
          }
        ]
      },
      {
        id: 'hk1-a2-sec',
        partBadge: 'Part A.2 • Listening (4 câu)',
        title: 'Nghe và điền số vào các bức tranh / Listen and number.',
        viHint: 'Con bấm nghe Bài Nghe A.2 rồi chọn số thứ tự (1, 2, 3, 4) cho các tranh B, C, D, E. Tranh A đã làm mẫu số 0.',
        audioId: 'hk1-a2',
        type: 'listen_number',
        numberChoices: ['1', '2', '3', '4'],
        items: [
          {
            id: 'hk1_a2_a',
            label: 'A',
            image: 'assets/images/hk1_cat.png',
            isExample: true,
            answer: '0',
            speakText: 'kitten'
          },
          {
            id: 'hk1_a2_b',
            label: 'B',
            image: 'assets/images/hk1_road_tree.png',
            answer: '3',
            speakText: 'road'
          },
          {
            id: 'hk1_a2_c',
            label: 'C',
            image: 'assets/images/hk1_question.png',
            answer: '2',
            speakText: 'question'
          },
          {
            id: 'hk1_a2_d',
            label: 'D',
            image: 'assets/images/hk1_bike.png',
            answer: '4',
            speakText: 'bike'
          },
          {
            id: 'hk1_a2_e',
            label: 'E',
            image: 'assets/images/hk1_van_red.png',
            answer: '1',
            speakText: 'van'
          }
        ]
      },
      {
        id: 'hk1-b-sec',
        partBadge: 'Part B • Reading (4 câu)',
        title: 'Nhìn và khoanh tròn đáp án đúng / Look and circle the correct answer.',
        viHint: 'Con nhìn bức tranh và chạm khoanh tròn từ tiếng Anh đúng ở bên dưới nhé!',
        type: 'read_circle_word',
        items: [
          {
            id: 'hk1_b_ex',
            numLabel: '0',
            isExample: true,
            image: 'assets/images/hk1_fox_sleep.png',
            options: ['Fox', 'Ox'],
            answer: 'Fox',
            speakText: 'Fox'
          },
          {
            id: 'hk1_b_1',
            numLabel: '1',
            image: 'assets/images/hk1_volleyball.png',
            options: ['Volleyball', 'Village'],
            answer: 'Volleyball',
            speakText: 'Volleyball'
          },
          {
            id: 'hk1_b_2',
            numLabel: '2',
            image: 'assets/images/hk1_sail.png',
            options: ['Sea', 'Sail'],
            answer: 'Sail',
            speakText: 'Sail'
          },
          {
            id: 'hk1_b_3',
            numLabel: '3',
            image: 'assets/images/hk1_popcorn.png',
            options: ['Popcorn', 'Pasta'],
            answer: 'Popcorn',
            speakText: 'Popcorn'
          },
          {
            id: 'hk1_b_4',
            numLabel: '4',
            image: 'assets/images/hk1_river.png',
            options: ['Road', 'River'],
            answer: 'River',
            speakText: 'River'
          }
        ]
      },
      {
        id: 'hk1-c-sec',
        partBadge: 'Part C • Writing (4 câu)',
        title: 'Điền MỘT chữ cái còn thiếu / Write ONE missing letter.',
        viHint: 'Con chọn 1 chữ cái trong khung gợi ý (X, P, J, Q) để điền vào chỗ trống tạo thành từ đúng nhé!',
        type: 'missing_letter',
        letterBank: [
          { letter: 'X', usedInExample: false },
          { letter: 'P', usedInExample: false },
          { letter: 'S', usedInExample: true },
          { letter: 'J', usedInExample: false },
          { letter: 'Q', usedInExample: false }
        ],
        choices: ['X', 'P', 'J', 'Q'],
        items: [
          {
            id: 'hk1_c_ex',
            numLabel: '0',
            isExample: true,
            image: 'assets/images/hk1_sea_wave.png',
            prefix: '',
            suffix: 'ea',
            answer: 'S',
            fullWord: 'Sea',
            speakText: 'Sea'
          },
          {
            id: 'hk1_c_1',
            numLabel: '1',
            image: 'assets/images/hk1_square_red.png',
            prefix: 'S',
            suffix: 'uare',
            answer: 'q',
            fullWord: 'Square',
            speakText: 'Square'
          },
          {
            id: 'hk1_c_2',
            numLabel: '2',
            image: 'assets/images/hk1_pizza.png',
            prefix: '',
            suffix: 'izza',
            answer: 'P',
            fullWord: 'Pizza',
            speakText: 'Pizza'
          },
          {
            id: 'hk1_c_3',
            numLabel: '3',
            image: 'assets/images/hk1_box_wood.png',
            prefix: 'Bo',
            suffix: '',
            answer: 'x',
            fullWord: 'Box',
            speakText: 'Box'
          },
          {
            id: 'hk1_c_4',
            numLabel: '4',
            image: 'assets/images/hk1_jam.png',
            prefix: '',
            suffix: 'am',
            answer: 'J',
            fullWord: 'Jam',
            speakText: 'Jam'
          }
        ]
      }
    ]
  }
];

// Phần Luyện Nói (Speaking) trích từ trang 4 Đề số 1 giúp bé ôn thêm phản xạ vấn đáp trên lớp
window.SPEAKING_DATA = {
  introQuestions: [
    { q: '1. What is your name?', sample: 'My name is ...', vi: 'Tên con là gì?' },
    { q: '2. How are you?', sample: "I'm fine, thank you!", vi: 'Hôm nay con có khỏe không?' },
    { q: '3. How old are you?', sample: "I'm seven years old.", vi: 'Con bao nhiêu tuổi?' },
    { q: '4. Can you draw a van?', sample: 'Yes, I can. / No, I can’t.', vi: 'Con có biết vẽ xe tải nhỏ không?' },
    { q: '5. Pass me the book, please!', sample: 'Here you are.', vi: 'Đưa giúp cô quyển sách nhé!' }
  ],
  pictureCards: [
    { image: 'assets/images/square_pink.png', q: "What's this?", a: "It's a square." },
    { image: 'assets/images/bike_pink.png', q: "What's this?", a: "It's a bike." },
    { image: 'assets/images/volleyball.png', q: "What's this?", a: "It's a volleyball." },
    { image: 'assets/images/boy_bike.png', q: 'What is he doing?', a: "He's riding a bike." }
  ]
};

window.AVATAR_LIST = [
  { emoji: '🐶', name: 'Cún Con' },
  { emoji: '🐱', name: 'Mèo Ngoan' },
  { emoji: '🐰', name: 'Thỏ Trắng' },
  { emoji: '🐼', name: 'Gấu Trúc' },
  { emoji: '🦊', name: 'Cáo Nhỏ' },
  { emoji: '🦁', name: 'Sư Tử' },
  { emoji: '🐸', name: 'Ếch Xanh' },
  { emoji: '🐨', name: 'Koala' },
  { emoji: '🐯', name: 'Hổ Vàng' },
  { emoji: '🦄', name: 'Kỳ Lân' },
  { emoji: '🐧', name: 'Chim Cánh Cụt' },
  { emoji: '🐝', name: 'Ong Chăm Chỉ' }
];
