const db = require('../db');
const { verifyPassword } = require('../helpers/passwords');

const authenticateUser = async (userId, password) => {
    try {
        const requestQuery = `
        Select user_password FROM users WHERE id = $1
        `
        const targetUser = await db.one(requestQuery, userId)
        return await verifyPassword(password, targetUser.user_password)
    } catch (err) {
        throw err;
    }
}

module.exports = { authenticateUser }
