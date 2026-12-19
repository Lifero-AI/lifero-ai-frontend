import { describe, expect, it } from 'vitest';
import { deploymentWarnings, siteOf } from './deployWarnings';

describe('siteOf', () => {
  it('returns the registrable domain, also for common second-level domains', () => {
    expect(siteOf('api.app.exemple.com')).toBe('exemple.com');
    expect(siteOf('exemple.com')).toBe('exemple.com');
    expect(siteOf('api.exemple.co.uk')).toBe('exemple.co.uk');
    expect(siteOf('app.societe.com.bj')).toBe('societe.com.bj');
    expect(siteOf('lifero-ai.onrender.com')).toBe('onrender.com');
    expect(siteOf('LiferoAI.Exemple.COM')).toBe('exemple.com');
  });

  it('leaves localhost and addresses alone', () => {
    expect(siteOf('localhost')).toBe('localhost');
    expect(siteOf('127.0.0.1')).toBe('127.0.0.1');
    expect(siteOf('::1')).toBe('::1');
  });
});

describe('deploymentWarnings', () => {
  it('says nothing in development', () => {
    expect(deploymentWarnings('http://localhost:8080/api/v1', 'localhost', false)).toEqual([]);
    expect(deploymentWarnings('https://lifero-ai.onrender.com/api/v1', 'liferoai.shalomdigitalsolutions.com', false)).toEqual([]);
  });

  it('names the root cause of the 419 when the site and the API are on two different sites', () => {
    const warnings = deploymentWarnings('https://lifero-ai.onrender.com/api/v1', 'liferoai.shalomdigitalsolutions.com', true);

    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('deux sites différents');
    expect(warnings[0]).toContain('shalomdigitalsolutions.com et onrender.com');
    expect(warnings[0]).toContain('Votre session a expiré');
    expect(warnings[0]).toContain('api.shalomdigitalsolutions.com');
    expect(warnings[0]).toContain('SESSION_DOMAIN=.shalomdigitalsolutions.com');
  });

  it('is silent when the API is on a subdomain of the same site, or on the same host', () => {
    expect(deploymentWarnings('https://api.liferoai.shalomdigitalsolutions.com/api/v1', 'liferoai.shalomdigitalsolutions.com', true)).toEqual([]);
    expect(deploymentWarnings('https://liferoai.shalomdigitalsolutions.com/api/v1', 'liferoai.shalomdigitalsolutions.com', true)).toEqual([]);
    expect(deploymentWarnings('/api/v1', 'liferoai.shalomdigitalsolutions.com', true)).toHaveLength(1);
  });

  it('flags a production build that still points at localhost', () => {
    const warnings = deploymentWarnings('http://localhost:8080/api/v1', 'liferoai.shalomdigitalsolutions.com', true);

    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('VITE_API_BASE_URL pointe vers localhost');
    expect(warnings[0]).toContain('redéployez');
  });

  it('does not complain when everything runs on localhost, even in a production build', () => {
    expect(deploymentWarnings('http://localhost:8080/api/v1', 'localhost', true)).toEqual([]);
  });

  it('reports an unreadable API address', () => {
    expect(deploymentWarnings('pas une adresse', 'liferoai.shalomdigitalsolutions.com', true)[0]).toContain("n'est pas une adresse valide");
  });
});
