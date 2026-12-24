SELECT day,page,source,action,offer,n
FROM metrics WHERE day>=date('now','+8 hours','-59 days')
ORDER BY day DESC;
