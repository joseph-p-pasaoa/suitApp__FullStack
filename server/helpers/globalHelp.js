/*
GLOBAL Routes Helper Functions | Server | SUITAPP Web App
GROUP 1: Amine Bensalem, Douglas MacKrell, Savita Madray, Joseph P. Pasaoa
*/


/* IMPORTS */
const { getUserById } = require('../queries/users.js'); // for checking if user exists after no results
const { authenticateUser } = require('../queries/authentication.js'); // for authentication


/* HELPERS */
const handleError = (err, req, res, next) => {
  if (res.headersSent) {
    console.log("err: res headers already exist. passing error to express");
    return next(err);
  }
  const [ code, msg = code ] = err.message.split('__');

  // without a status code prefix, the error was not thrown on purpose: keep its details in the log
  if (msg === code || !/^\d{3}$/.test(code)) {
    console.log("(back)", err);
    res.status(500);
    return res.json({
        status: "fail",
        message: "error: something went wrong on the server",
        payload: null
    });
  }

  res.status(parseInt(code));
  console.log(code[0] === '4' ? "(front)" : "(back)", msg);
  res.json({
      status: "fail",
      message: msg,
      payload: null
  });
};

const getAuth = async (currUserId, password) => {
  try {
    return await authenticateUser(currUserId, password);
  } catch (err) {
    throw new Error(err.message === "No data returned from the query."
      ? "404__error: authentication failure"
      : "401__error: authentication failure"
    );
  }
}

const checkDoesUserExist = async (resultArray, userId) => {
  try {
    if (resultArray.length === 0) {
      const doesUserExist = await getUserById(userId);
      if (doesUserExist === 'no match') {
        throw new Error("400__error: user does not exist");
      }
    }
  } catch (err) {
    throw (err);
  }
}


module.exports = {
  handleError,
  getAuth,
  checkDoesUserExist
}
