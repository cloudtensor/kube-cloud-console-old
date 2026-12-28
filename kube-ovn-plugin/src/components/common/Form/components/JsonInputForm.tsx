import { useTranslation } from '@kinvolk/headlamp-plugin/lib';
import { Alert, Box, Grid } from '@mui/material';
import React from 'react';
import { FieldFactory } from '../fields';
import { FormContext } from '../FormContext';
import { useForm } from '../hooks/useForm';
import { JsonInputFormProps } from '../types';
import { createValidationRules } from '../validationRules';
import { JsonPreview } from './JsonPreview';

export const JsonInputForm: React.FC<JsonInputFormProps> = ({
  fields,
  onChange,
  canSubmit,
  onValidationChange,
  initialData = {},
  resRecord,
  showPreview,
  postProcessor,
}) => {
  const { t } = useTranslation('kube-ovn-plugin');
  const validationRules = createValidationRules(t);

  const {
    formValues,
    errors,
    touched,
    isFormValid,
    hasTouched,
    fetchedDataCache,
    handleFieldChange,
    handleBlur,
    isFieldDisabledByMutualExclusion,
    isFieldDynamicallyDisabled,
    getDynamicHelperText,
    setFetchedDataCache,
    assembleJsonData,
  } = useForm(
    fields,
    validationRules,
    initialData,
    onChange,
    canSubmit,
    onValidationChange,
    resRecord,
    postProcessor
  );

  return (
    <FormContext.Provider value={{ isMultiRowForm: false }}>
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          flex: 1,
          minHeight: 0,
          overflow: 'auto',
        }}
      >
        <Box sx={{ flex: '0 0 auto', p: 3 }}>
          <Grid container spacing={3}>
            {fields?.map(field => {
              const isDynamicDisabled = isFieldDynamicallyDisabled(field.id);
              const dynamicHelperText = getDynamicHelperText(field.id);
              return (
                <Grid
                  item
                  xs={field.gridXs ?? 12}
                  sm={field.gridSm}
                  md={field.gridMd ?? 12}
                  lg={field.gridLg}
                  xl={field.gridXl}
                  key={field.id}
                  hidden={field?.hidden || false}
                >
                  {field.inputType === 'selectFetch' && field.FetchDataProvider ? (
                    <field.FetchDataProvider
                      {...(field.dependsOn && {
                        key: String(formValues[field.dependsOn]),
                        dependValue: String(formValues[field.dependsOn]),
                      })}
                      setResRecord={setFetchedDataCache}
                    >
                      <FieldFactory
                        field={field}
                        value={formValues[field.id]}
                        onChange={val => handleFieldChange(field.id, val)}
                        onBlur={handleBlur(field.id)}
                        error={touched[field.id] ? errors[field.id] : undefined}
                        touched={touched[field.id]}
                        disabled={
                          field.disabled ||
                          isFieldDisabledByMutualExclusion(field.id) ||
                          isDynamicDisabled
                        }
                        helperText={dynamicHelperText ?? field.helperText}
                        resRecord={resRecord}
                        fetchedDataCache={fetchedDataCache}
                        formValues={formValues}
                      />
                    </field.FetchDataProvider>
                  ) : (
                    <FieldFactory
                      field={field}
                      value={formValues[field.id]}
                      onChange={val => handleFieldChange(field.id, val)}
                      onBlur={handleBlur(field.id)}
                      error={touched[field.id] ? errors[field.id] : undefined}
                      touched={touched[field.id]}
                      disabled={
                        field.disabled ||
                        isFieldDisabledByMutualExclusion(field.id) ||
                        isDynamicDisabled
                      }
                      helperText={dynamicHelperText ?? field.helperText}
                      resRecord={resRecord}
                      fetchedDataCache={fetchedDataCache}
                      formValues={formValues}
                    />
                  )}
                </Grid>
              );
            })}
          </Grid>
        </Box>

        {hasTouched && (
          <Box sx={{ flex: 0, mb: 2, px: 3 }}>
            {isFormValid ? (
              <Alert severity="success">{t('formField.allValid')}</Alert>
            ) : (
              <Alert severity="error">{t('formField.hasErrors')}</Alert>
            )}
          </Box>
        )}

        {showPreview && (
          <Box
            sx={{
              flex: '0 0 auto',
              display: 'flex',
              flexDirection: 'column',
              minHeight: 200,
              px: 3,
              pb: 3,
            }}
          >
            <JsonPreview content={assembleJsonData()} />
          </Box>
        )}
      </Box>
    </FormContext.Provider>
  );
};

export default JsonInputForm;
