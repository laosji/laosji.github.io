SELECT day, offer,
  SUM(CASE WHEN action='open' THEN n ELSE 0 END) AS details_opened,
  SUM(CASE WHEN action='copy' THEN n ELSE 0 END) AS codes_copied,
  SUM(CASE WHEN action='visit' THEN n ELSE 0 END) AS activity_clicks,
  SUM(n) AS interactions
FROM daily
GROUP BY day, offer
ORDER BY day DESC, interactions DESC;
