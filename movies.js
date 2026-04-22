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

      // 영화 제목 (title 타입)
      const title = props['이름']?.title?.[0]?.plain_text || '제목 없음';

      // 다중선택 태그 (CQ, HENDY)
      const tagOptions = props['태그']?.multi_select || [];
      const tags = tagOptions.map((t) => t.name.toLowerCase()); // ['cq', 'hendy']

      // CQ 리뷰
      const cqReview = props['CQ리뷰']?.rich_text?.[0]?.plain_text || '';

      // HENDY 리뷰
      const hendyReview = props['HENDY리뷰']?.rich_text?.[0]?.plain_text || '';

      return { title, tags, cqReview, hendyReview };
    });

    return res.status(200).json({ movies });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
