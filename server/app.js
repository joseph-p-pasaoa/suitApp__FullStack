const createError = require('http-errors');
const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const logger = require('morgan');
const cors = require('cors');
const helmet = require('helmet');

const usersRouter = require('./routes/users');
const postsRouter = require('./routes/posts');
const followsRouter = require('./routes/follows');
const commentsRouter = require('./routes/comments');
const reactionsRouter = require('./routes/reactions');
const eventsRouter = require('./routes/events');

const app = express();

app.use(helmet({
  // the client runs on another local port and loads avatars and post photos from this server
  crossOriginResourcePolicy: { policy: 'same-site' }
}));
app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use((req, res, next) => {
  req.body ??= {}; // Express 5 leaves it unset on requests without a body
  next();
});
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));
app.use(cors());

app.use('/users', usersRouter);
app.use('/posts', postsRouter);
app.use('/follows', followsRouter);
app.use('/comments', commentsRouter);
app.use('/reactions', reactionsRouter);
app.use('/events', eventsRouter);

// catch 404 and forward to error handler
app.use(function(req, res, next) {
  next(createError(404));
});

// error handler
app.use(function(err, req, res, next) {
  // set locals, only providing error in development
  res.locals.message = err.message;
  res.locals.error = req.app.get('env') === 'development' ? err : {};

  // render the error page
  // a rejected upload (too large, too many files) is the sender's mistake, not a server failure
  res.status(err.status || (err.name === 'MulterError' ? 400 : 500));
  res.send('error');
});

module.exports = app;
