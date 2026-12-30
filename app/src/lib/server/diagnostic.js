// The competency test. It lives on the server so the browser never receives the answers before the test is marked.
// Five questions per skill: two easy, two medium, one hard. The correct option is `a`.
const bank = {
  'Survey Design': [
    ['Easy', 'Why do large surveys divide the population into strata before sampling?', ['To avoid training field staff', 'To make every household respond', 'To make sure each important group is represented', 'To remove the need for weights'], 2, 'Sampling inside each stratum guarantees that every group appears, and it usually lowers sampling error.'],
    ['Easy', 'What is wrong with the question "Don\'t you agree that the scheme helped you?"', ['It is a leading question', 'It is an open question', 'It has too many options', 'It is a filter question'], 0, 'The wording pushes the respondent towards "yes".'],
    ['Medium', 'What is a sampling frame?', ['The schedule used by the investigator', 'The list of units from which the sample is drawn', 'The margin of error of the survey', 'The table of final estimates'], 1, 'If units are missing from the frame, they have no chance of selection and coverage error follows.'],
    ['Medium', 'You interview 10 households in each selected village instead of choosing the same number of households at random. What usually happens to the sampling error?', ['It becomes zero', 'It falls, because travel is shorter', 'It does not change', 'It rises, because neighbours are often alike'], 3, 'Households in one village tend to resemble each other, so each extra interview there adds less new information.'],
    ['Hard', 'A survey of 1,000 households has a design effect of 2. What is the effective sample size?', ['250', '500', '1,000', '2,000'], 1, 'Effective sample size is the actual size divided by the design effect: 1,000 / 2 = 500.'],
  ],
  'GIS & Spatial Analysis': [
    ['Easy', 'Which geometry normally stores a district boundary?', ['Point', 'Line', 'Raster cell', 'Polygon'], 3, 'A boundary encloses an area, so it is stored as a polygon.'],
    ['Easy', 'Which reference system do GPS receivers use for latitude and longitude?', ['WGS 84', 'UTM Zone 1', 'Web Mercator', 'Indian National Grid'], 0, 'GPS positions are given in WGS 84.'],
    ['Medium', 'You have a table of district populations and a map of districts. What do you need to put the numbers on the map?', ['A buffer around each district', 'A satellite image', 'A join on a shared district code', 'A heat map plug-in'], 2, 'An attribute join links rows to shapes. Codes are safer than names, which can be spelt in several ways.'],
    ['Medium', 'You need to compare the areas of states accurately. Which coordinate system should you use?', ['Latitude and longitude in degrees', 'An equal-area projection', 'Web Mercator', 'Any system, because area never changes'], 1, 'Equal-area projections keep areas correct. Web Mercator enlarges places far from the equator.'],
    ['Hard', 'A correlation measured across villages changes when the same data is grouped into districts. What is this called?', ['Geocoding error', 'Kriging', 'The modifiable areal unit problem', 'Datum shift'], 2, 'Results can depend on how areas are drawn and how large they are.'],
  ],
  'Data Science & Analytics': [
    ['Easy', 'Which chart best shows how a price index moved month by month?', ['Line chart', 'Pie chart', 'Scatter plot', 'Tree map'], 0, 'A line shows change over an ordered time axis.'],
    ['Easy', 'A few households earn far more than the rest. Which figure best describes a typical income?', ['Mean', 'Maximum', 'Range', 'Median'], 3, 'Very high values pull the mean up. The median stays at the middle household.'],
    ['Medium', 'You join households to a benefits table and must keep every household, even those without a benefit. Which join do you use?', ['Inner join', 'Left join from households', 'Cross join', 'Right join from households'], 1, 'A left join keeps all rows of the first table and leaves blanks where there is no match.'],
    ['Medium', 'Rich households refuse the income question more often, and you delete all rows with missing income. What happens to average income?', ['It is unaffected', 'It is too high', 'It is too low', 'It becomes the median'], 2, 'The missing households are richer than those left, so the average is biased downwards.'],
    ['Hard', 'Literacy rises in every state, yet the national rate falls. What can explain this?', ['The share of people in low-literacy states grew', 'The national rate must be wrong', 'Rounding in each state', 'A larger sample in each state'], 0, "This is Simpson's paradox: a change in the mix of groups can reverse the overall trend."],
  ],
  'AI & Machine Learning': [
    ['Easy', 'What does supervised learning need?', ['A supervisor who approves each result', 'Examples with known answers', 'An internet connection', 'Data without any labels'], 1, 'The model learns from inputs paired with the correct output.'],
    ['Easy', 'A model is excellent on its training data and poor on new data. What is this called?', ['Underfitting', 'Clustering', 'Overfitting', 'Sampling'], 2, 'The model memorised details of the training data that do not hold elsewhere.'],
    ['Medium', 'Only 1% of records are errors. A model that never flags an error is 99% accurate. Which measure exposes the problem?', ['Recall', 'Accuracy on more data', 'Training time', 'Number of features'], 0, 'Recall is the share of real errors that were found. Here it is zero.'],
    ['Medium', 'Why keep a test set apart until the end?', ['To make training faster', 'To give the model more examples', 'To save storage', 'To estimate how the model does on unseen data'], 3, 'Once test data influences choices, the score stops being an honest estimate.'],
    ['Hard', 'A language model assigns occupation codes to survey answers. What should you do before publishing results?', ['Ask the model how sure it is', 'Use longer prompts', 'Compare a random sample with codes from trained staff and report the error rate', 'Run it twice and keep the second result'], 2, 'Only a comparison with reliable human codes measures the real error. A model can be confident and wrong.'],
  ],
  'Statistical Methods': [
    ['Easy', 'You make a simple random sample four times larger. What happens to the standard error of the mean?', ['It doubles', 'It halves', 'It falls to a quarter', 'It stays the same'], 1, 'Standard error falls with the square root of the sample size, and the square root of 4 is 2.'],
    ['Easy', 'Two indicators have a correlation of 0.8. What can you conclude?', ['One causes the other', 'They are 80% identical', 'The sample is large', 'They tend to rise together'], 3, 'Correlation shows association. It does not show cause.'],
    ['Medium', 'What does "95% confidence" mean for a confidence interval?', ['About 95% of intervals built this way contain the true value', '95% of the population lies in the interval', 'The estimate is 95% correct', '95% of the sample answered'], 0, 'The 95% describes how the method performs over repeated samples.'],
    ['Medium', 'A test gives a p-value of 0.03. What does it mean?', ['There is a 3% chance that the finding is true', 'The effect is 3% in size', 'If there were no effect, a result this extreme would occur about 3% of the time', '3% of the data is wrong'], 2, 'A p-value assumes no effect and asks how unusual the data would then be.'],
    ['Hard', 'Which price index weights prices by base-period quantities?', ['Paasche', 'Laspeyres', 'Fisher', 'Törnqvist'], 1, 'Laspeyres fixes quantities at the base period. Paasche uses current-period quantities.'],
  ],
  'Data Governance': [
    ['Easy', 'What must you remove first before you share survey microdata?', ['Names, phone numbers and addresses', 'Household size', 'The survey round', 'Column headings'], 0, 'Direct identifiers point to a person at once. Other fields may still need treatment afterwards.'],
    ['Easy', 'What is metadata?', ['Data with errors', 'A backup copy', 'Information that describes data, such as definitions and method', 'Data collected by phone'], 2, 'Metadata lets another user understand and reuse the figures correctly.'],
    ['Medium', 'Which Indian law deals specifically with digital personal data?', ['Right to Information Act, 2005', 'Census Act, 1948', 'Companies Act, 2013', 'Digital Personal Data Protection Act, 2023'], 3, 'The DPDP Act, 2023 sets duties for those who process digital personal data.'],
    ['Medium', 'A published table would show turnover for a district that has only two factories. What should you do?', ['Publish it with a footnote', 'Suppress the cell or merge it with another district', 'Publish it because no names appear', 'Round it to the nearest rupee'], 1, "Each factory could subtract its own figure and learn the other's turnover."],
    ['Hard', 'A dataset is k-anonymous with k = 5. What does that guarantee?', ['Five fields were removed', 'Five people approved the release', 'Each record matches at least four others on the identifying fields', 'Only 5% of people can be identified'], 2, 'Every combination of the quasi-identifying fields appears in at least five records.'],
  ],
};

export const DIAGNOSTIC_MINUTES = 30;
export const diagnosticQuestions = Object.entries(bank).flatMap(([skill, items]) =>
  items.map(([difficulty, question, options, correctAnswer, explanation]) => ({ skill, difficulty, question, options, correctAnswer, explanation })));

export const publicQuestions = diagnosticQuestions.map(({ skill, question, options }) => ({ skill, question, options }));
