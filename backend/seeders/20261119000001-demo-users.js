'use strict';
const bcrypt = require('bcryptjs');

module.exports = {
    async up(queryInterface, Sequelize) {
        const salt = await bcrypt.genSalt(10);

        await queryInterface.bulkInsert('users', [
            {
                username: 'admin',
                password_hash: await bcrypt.hash('admin123', salt),
                role: 'admin',
                full_name: 'Администратор Системы',
                createdAt: new Date(),
                updatedAt: new Date()
            },
            {
                username: 'teacher',
                password_hash: await bcrypt.hash('teacher123', salt),
                role: 'teacher',
                full_name: 'Иванов Иван Иванович',
                createdAt: new Date(),
                updatedAt: new Date()
            },
            {
                username: 'student',
                password_hash: await bcrypt.hash('student123', salt),
                role: 'student',
                full_name: 'Петров Пётр Петрович',
                createdAt: new Date(),
                updatedAt: new Date()
            },
            {
                username: 'manager',
                password_hash: await bcrypt.hash('manager123', salt),
                role: 'manager',
                full_name: 'Сидоров Сидор Сидорович',
                createdAt: new Date(),
                updatedAt: new Date()
            }
        ], {});
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.bulkDelete('users', null, {});
    }
};