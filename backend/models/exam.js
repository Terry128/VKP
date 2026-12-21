'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Exam extends Model {
    static associate(models) {
      Exam.belongsTo(models.User, { foreignKey: 'author_id', as: 'author' });
      Exam.hasMany(models.Question, { foreignKey: 'exam_id', as: 'questions', onDelete: 'CASCADE' });
      Exam.hasMany(models.Result, { foreignKey: 'exam_id', as: 'results' });
    }
  }

  Exam.init({
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    title: {
      type: DataTypes.STRING(200),
      allowNull: false,
      validate: { len: [3, 200] }
    },
    duration_minutes: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 30,
      validate: { min: 5, max: 240 }
    },
    author_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'users', key: 'id' }
    }
  }, {
    sequelize,
    modelName: 'Exam',
    tableName: 'exams',
    timestamps: true
  });

  return Exam;
};