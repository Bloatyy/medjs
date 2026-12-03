import { useState } from 'react';
import { ArrowLeft, Upload } from 'lucide-react';

import { checkPrescriptionFile, getMaxUploadSizeLabel } from '@medicare/shared';

import { PrescriptionDropzone } from '../components/prescriptions/PrescriptionDropzone';
import { Container } from '../components/layout/Container';
import { Footer } from '../components/layout/Footer';
import { Header } from '../components/layout/Header';
import { Section } from '../components/layout/Section';
import { Button } from '../components/ui/Button';
import { ButtonLink } from '../components/ui/Button';
import { useAuth } from '../auth/authContext';
import { uploadPrescription } from '../services/prescriptions';
import { navigate } from '../router/navigate';
import {
  buildLoginHash,
  buildPrescriptionDetailHash,
  buildPrescriptionsHash,
} from '../router/routes';

export function PrescriptionUploadPage({
  replacesPrescriptionId = null,
}) {
  const { status: authStatus } = useAuth();
  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState(null);
  const [formError, setFormError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleFileChange = (next) => {
    setFile(next);
    setFileError(null);
    setFormError(null);
    setNotice(null);

    if (!next) {
      return;
    }

    const check = checkPrescriptionFile(next);

    if (!check.valid) {
      setFileError(check.issues.join(' '));
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (isUploading) {
      return;
    }

    setFormError(null);
    setNotice(null);

    if (!file) {
      setFileError('Choose a prescription document to upload.');
      return;
    }

    const check = checkPrescriptionFile(file);

    if (!check.valid) {
      setFileError(check.issues.join(' '));
      return;
    }

    setIsUploading(true);

    try {
      const prescription = await uploadPrescription(file, replacesPrescriptionId);

      setNotice('Your prescription was uploaded and is waiting for a pharmacist.');
      navigate(buildPrescriptionDetailHash(prescription.id));
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : 'The prescription could not be uploaded.',
      );
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <>
      <Header />

      <main id="main-content">
        <Section tone="subtle" labelledBy="upload-heading">
          <Container narrow>
            <ButtonLink
              variant="ghost"
              size="sm"
              href={buildPrescriptionsHash()}
              iconLeft={<ArrowLeft size={16} />}
            >
              Back to your prescriptions
            </ButtonLink>

            <div className="mc-auth">
              <div className="mc-auth__panel">
                <span className="mc-eyebrow">Upload a prescription</span>
                <h1 className="mc-auth__title" id="upload-heading">
                  Share your prescription
                </h1>
                <p className="mc-auth__subtitle">
                  Upload a clear photo or a PDF of your prescription. A pharmacist reviews it before
                  any prescription medicine is dispensed.
                </p>

                {authStatus === 'loading' ? (
                  <p className="mc-catalog-status" role="status">
                    Checking your session...
                  </p>
                ) : null}

                {authStatus === 'anonymous' ? (
                  <div className="mc-account__locked">
                    <p className="mc-account__locked-text">Sign in to upload a prescription.</p>
                    <ButtonLink href={buildLoginHash()}>Sign in</ButtonLink>
                  </div>
                ) : null}

                {authStatus === 'authenticated' ? (
                  <>
                    {formError ? (
                      <p className="mc-alert mc-alert--error" role="alert">
                        {formError}
                      </p>
                    ) : null}

                    {notice ? (
                      <p className="mc-alert mc-alert--success" role="status">
                        {notice}
                      </p>
                    ) : null}

                    <form className="mc-form" onSubmit={handleSubmit} noValidate>
                      <PrescriptionDropzone
                        file={file}
                        onFileChange={handleFileChange}
                        disabled={isUploading}
                        error={fileError}
                      />

                      <div className="mc-prescriptions__actions">
                        <Button
                          type="submit"
                          disabled={isUploading}
                          iconLeft={<Upload size={16} />}
                        >
                          {isUploading ? 'Uploading...' : 'Upload prescription'}
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          disabled={isUploading}
                          onClick={() => navigate(buildPrescriptionsHash())}
                        >
                          Cancel
                        </Button>
                      </div>

                      <p className="mc-form-note">
                        Accepted formats: PDF, JPEG and PNG. Maximum size: {getMaxUploadSizeLabel()}
                        .
                      </p>
                    </form>
                  </>
                ) : null}
              </div>
            </div>
          </Container>
        </Section>
      </main>

      <Footer />
    </>
  );
}
