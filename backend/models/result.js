'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Result extends Model {
    static associate(models) {
      Result.belongsTo(models.Exam, { foreignKey: 'exam_id', as: 'exam' });
      Result.belongsTo(models.User, { foreignKey: 'student_id', as: 'student' });
    }
  }

  Result.init({
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    exam_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'exams', key: 'id' }
    },
    student_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'users', key: 'id' }
    },
    score: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: { min: 0 }
    },
    total: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: { min: 1 }
    }
  }, {
    sequelize,
    modelName: 'Result',
    tableName: 'results',
    timestamps: true
  });

  return Result;
};