import { inject, Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { AdoSettings, AdoGitPr, PrChangesResponse, PrFileContent } from '../../types/ado.types';
import { map, switchMap } from 'rxjs/operators';
import { forkJoin, Observable } from 'rxjs';
import { ProjectType } from '../../enums/project-type.enum';
import { REVIEW_CONFIGS } from '../../constants/review.contant';

@Injectable({
  providedIn: 'root',
})
export class AdoPrHandler {
  private http = inject(HttpClient);

  private baseRepoUrl = '';
  private basePrUrl = '';

  private readonly headers = new HttpHeaders({
    'Authorization': 'Basic ' + btoa(':' + environment.ado.pat), // ADO expects a PAT encoded in Base64 for Basic Auth
    'Content-Type': 'application/json'
  });

  constructor() {
    this.logMissingSettings();
    this.setUrls();
  }

  getPrContent(prId: number, projectType: ProjectType): Observable<PrFileContent[]> {
    const config = REVIEW_CONFIGS[projectType];
    const params = this.getBaseParams();

    return this.http.get<AdoGitPr>(
      `${this.basePrUrl}/${prId}`,
      { params }
    ).pipe(
      switchMap((prData) => {
        const commitId = prData.lastMergeSourceCommit.commitId;
        return this.http.get<PrChangesResponse>(
          `${this.baseRepoUrl}/pullRequests/${prId}/changes`,
          { params }
        ).pipe(
          map((response) => {
            const filteredPaths = response.changeEntries
              .filter((entry) => {
                const path = entry.item?.path?.toLowerCase();

                // Filter out non-file types and deleted files
                if (!entry.item || entry.item.isFolder || entry.changeType === 'delete') return false;

                // Filter out unallowed extensions/files
                const isAllowedExt = config.extensions.some(ext => path.endsWith(ext));
                const isImportant = config.importantFiles.some(f => path.includes(f.toLowerCase()));

                return isAllowedExt || isImportant;
              })
              .map((entry) => entry.item.path);
            
              return {
                commitId,
                paths: filteredPaths
              };
          })
          // map((response) => ({
          //   commitId,
          //   paths: response.changeEntries
          //     .filter(e => e.item && !e.item.isFolder && e.changeType !== 'delete')
          //     .map(e => e.item.path)
          // }))
        );
      }),
      switchMap(({ commitId, paths }) => {
        const requests = paths.map(path => this.fetchRawFile(commitId, path));
        return forkJoin(requests);
      })
    );
  }

  private fetchRawFile(commitId: string, path: string): Observable<PrFileContent> {
    const params = this.getBaseParams()
      .set('path', path)
      .set('versionDescriptor[version]', commitId)
      .set('$format', 'text');

    return this.http.get(
      `${this.baseRepoUrl}/items`,
      { params, responseType: 'text' }
    ).pipe(
      map((content: string) => ({ path, content }))
    );
  }

  private getBaseParams(): HttpParams {
    return new HttpParams()
      .set('api-version', '7.1');
  }

  // https://dev.azure.com/{organization}/{project}/_apis/git/pullrequests/{pullRequestId}?api-version=7.1
  // https://dev.azure.com/{organization}/{project}/_apis/git/repositories/{repositoryId}/pullRequests/{pullRequestId}/changes?api-version=7.1
  // https://dev.azure.com/{organization}/{project}/_apis/git/repositories/{repositoryId}/items?path={path}&versionDescriptor[version]={commitId}&$format=text&api-version=7.1

  private setUrls(): void {
    const {
      proxyUrl,
      org,
      project,
      repoId
    } = environment.ado as AdoSettings;

    const baseUrl = `${proxyUrl}/${org}/${project}/_apis/git`;

    this.baseRepoUrl = `${baseUrl}/repositories/${repoId}`;
    this.basePrUrl = `${baseUrl}/pullrequests`;
  }

  private logMissingSettings(): void {
    const msgPrefix = "MISSING CONFIG :: ADO ::";
    const ado = environment.ado as AdoSettings;

    if (!ado.pat) console.error(`${msgPrefix} PAT`);
    if (!ado.org) console.error(`${msgPrefix} Organization`);
    if (!ado.project) console.error(`${msgPrefix} Project`);
    if (ado.repoId == 0) console.error(`${msgPrefix} Repository ID`);
  }
}
