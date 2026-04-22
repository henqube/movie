export default async function handler(req, res) {
  // CORS 허용
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const NOTION_API_KEY = process.env.NOTION_API_KEY;
  const DATABASE_ID = '34ab74a28aed8023a2ebdab54ca1dcb2';

  try {
    const response = await fetch(`https://api.notion.com/v1/databases/${DATABASE_ID}/query`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${NOTION_API_KEY}`,
        'Notion-Version': '2022-06-28',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sorts: [
          {
            timestamp: 'created_time',
            direction: 'descending',
          },
        ],
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      return res.status(response.status).json({ error: err });
    }

    const data = await response.json();

    // 노션 DB 데이터를 프론트에서 쓰기 좋은 형태로 가공
    const movies = data.results.map((page) => {
      const props = page.properties;

      // 영화 제목
      const title = props['제목']?.title?.[0]?.plain_text || '제목 없음';

      // 추천인 다중선택 → ['cq', 'hendy']
      const tagOptions = props['추천인']?.multi_select || [];
      const tags = tagOptions.map((t) => t.name.toLowerCase());

      // 리뷰 전체 텍스트
      const rawReview = props['리뷰']?.rich_text?.map((r) => r.plain_text).join('') || '';

      // CQ / HENDY 리뷰 파싱
      let cqReview = '';
      let hendyReview = '';

      if (tags.length === 1) {
        // 추천인이 하나면 리뷰 전체가 그 사람 것
        if (tags.includes('cq')) cqReview = rawReview.trim();
        if (tags.includes('hendy')) hendyReview = rawReview.trim();
      } else {
        // 둘 다 있으면 "CQ\n내용\n\nHENDY\n내용" 형태로 파싱
        const cqMatch = rawReview.match(/CQ\s*\n([\s\S]*?)(?=HENDY\s*\n|$)/i);
        const hendyMatch = rawReview.match(/HENDY\s*\n([\s\S]*?)(?=CQ\s*\n|$)/i);
        cqReview = cqMatch ? cqMatch[1].trim() : '';
        hendyReview = hendyMatch ? hendyMatch[1].trim() : '';
      }

      return { title, tags, cqReview, hendyReview };
    });

    return res.status(200).json({ movies });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
