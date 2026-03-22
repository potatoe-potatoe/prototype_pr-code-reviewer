import { ProjectType } from "../enums/project-type.enum";
import { ReviewConfig } from "../types/review.types";

export const REVIEW_CONFIGS: Record<ProjectType, ReviewConfig> = {
  [ProjectType.Angular]: {
    name: 'Angular / TypeScript',
    extensions: [
      '.ts',
      '.html',
      '.css',
      '.scss'
    ],
    importantFiles: [
      'package.json',
      'angular.json'
    ]
  },
  [ProjectType.DotNet]: {
    name: '.NET / C#',
    extensions: [
      '.cs'
    ],
    importantFiles: [
      'appsettings.json',
      'appsettings.Development.json'
    ]
  },
};