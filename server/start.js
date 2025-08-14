const path = require('path');
const app = require('./index');

const PORT = process.env.PORT || 3000;

app.use(require('express').static(path.join(__dirname, 'public')));

app.get('*', (req, res, next) => {
	if (req.path.startsWith('/api/')) return next();
	res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
	console.log(`🚀 Server listening on port ${PORT}`);
});